/**
 * 部署 dist/ 到宝塔服务器（SFTP）。
 * 用法：bun run deploy   （该命令会先 build 再执行本脚本）
 * 配置见 .env.example，Bun 会自动加载 .env，无需 dotenv。
 *
 * 策略：全部操作限制在 SFTP_REMOTE_DIR 内部 —— 先传到内部 .deploy-tmp，
 * 再把旧内容移到内部 .deploy-trash、新内容提升回根目录，最后删 trash。
 * 上传期间 Nginx 仍指向旧文件，只有搬移的毫秒级空窗。不做备份。
 */
import Client from 'ssh2-sftp-client'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

type ConnectOptions = Parameters<Client['connect']>[0]

/** 递归统计目录里的文件数，用作上传进度的分母 */
function countFiles(dir: string): number {
  let count = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      count += countFiles(path.join(dir, entry.name))
    } else {
      count++
    }
  }
  return count
}

/** 把 srcDir 下的所有条目移动到 dstDir（同一文件系统），可排除若干名字；dstDir 需已存在 */
async function moveContents(
  sftp: Client,
  srcDir: string,
  dstDir: string,
  exclude: string[] = [],
): Promise<void> {
  const items = await sftp.list(srcDir)
  for (const item of items) {
    if (exclude.includes(item.name)) continue
    await sftp.rename(`${srcDir}/${item.name}`, `${dstDir}/${item.name}`)
  }
}

const env = process.env

function readConfig() {
  const required = ['SFTP_HOST', 'SFTP_USER', 'SFTP_REMOTE_DIR'] as const
  const missing = required.filter((key) => !env[key])
  if (missing.length) {
    throw new Error(`缺少环境变量：${missing.join(', ')}（请检查 .env）`)
  }

  const password = env.SFTP_PASSWORD
  const privateKeyPath = env.SFTP_PRIVATE_KEY_PATH
  if (!password && !privateKeyPath) {
    throw new Error('SFTP_PASSWORD 与 SFTP_PRIVATE_KEY_PATH 至少配置一个')
  }

  const connect: ConnectOptions = {
    host: env.SFTP_HOST!,
    port: Number(env.SFTP_PORT || 22),
    username: env.SFTP_USER!,
  }
  if (privateKeyPath) {
    connect.privateKey = readFileSync(privateKeyPath)
  } else {
    connect.password = password!
  }

  // 去掉末尾斜杠，便于拼临时目录名
  const remoteDir = env.SFTP_REMOTE_DIR!.replace(/\/+$/, '')
  return { connect, remoteDir }
}

async function main() {
  const { connect, remoteDir } = readConfig()
  // 所有中转目录都在 remoteDir 内部，不在外面产生兄弟目录
  const tmpDir = `${remoteDir}/.deploy-tmp`
  const trashDir = `${remoteDir}/.deploy-trash`
  const localDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist')

  if (!existsSync(localDir)) {
    throw new Error(`本地 ${localDir} 不存在，请先执行 bun run build`)
  }

  const sftp = new Client()
  let uploaded = 0 // 已上传文件数
  const totalFiles = countFiles(localDir)

  // uploadDir 每成功传完一个文件触发一次 upload 事件，用 \r 原地刷新进度
  sftp.on('upload', (info: { source: string; destination: string }) => {
    uploaded++
    const pct = totalFiles ? Math.round((uploaded / totalFiles) * 100) : 0
    process.stdout.write(`\r  上传进度：${uploaded}/${totalFiles} 个文件 (${pct}%)  ${path.basename(info.source).slice(0, 40)}`)
  })

  try {
    console.log(`连接 ${connect.host}:${connect.port} ...`)
    await sftp.connect(connect)

    // 清理上次可能残留的内部目录（部署中途失败留下）
    for (const dir of [tmpDir, trashDir]) {
      if (await sftp.exists(dir)) {
        console.log(`清理残留目录 ${dir} ...`)
        await sftp.rmdir(dir, true)
      }
    }

    // 1. 上传到根目录内部的临时目录：这期间线上旧文件不受影响
    console.log(`上传 dist/ 到 ${tmpDir}（共 ${totalFiles} 个文件）...`)
    await sftp.mkdir(tmpDir, true)
    await sftp.uploadDir(localDir, tmpDir)
    process.stdout.write('\n') // 结束进度行，让后续日志从新行开始

    // 2. 切换（全部在 remoteDir 内部完成）：
    //    a) 旧内容 -> .deploy-trash
    //    b) 新内容从 .deploy-tmp 提升回根目录
    //    c) 删除 .deploy-trash
    await sftp.mkdir(trashDir, true)
    console.log('搬移旧内容到 .deploy-trash ...')
    // 排除两个内部目录：否则会把刚传好的 .deploy-tmp 和 trash 自己一起搬走
    await moveContents(sftp, remoteDir, trashDir, ['.deploy-tmp', '.deploy-trash'])

    console.log('提升新内容到根目录 ...')
    await moveContents(sftp, tmpDir, remoteDir)

    await sftp.rmdir(tmpDir, true)
    await sftp.rmdir(trashDir, true)

    console.log('部署完成，线上已更新')
  } catch (err) {
    if (uploaded > 0) process.stdout.write('\n') // 上传失败时也要结束进度行
    console.error('部署失败：', err)
    process.exitCode = 1
  } finally {
    await sftp.end()
  }
}

main()
