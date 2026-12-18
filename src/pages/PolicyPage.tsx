/**
 * 政策与隐私页：/dashboard/policy，单页内 3 个文档用 Tab 切换。
 * 内容来自 src/content/policies.ts（前端内置，后端无政策接口）。
 */
import { useState } from 'react'
import { useDocumentMeta } from '@/hooks/useDocumentMeta'
import { POLICY_DOCS } from '@/content/policies'

export function PolicyPanel() {
  useDocumentMeta('政策与隐私')
  const [activeId, setActiveId] = useState(POLICY_DOCS[0].id)
  const doc = POLICY_DOCS.find((d) => d.id === activeId) ?? POLICY_DOCS[0]

  return (
    <>
      <h1 className="mb-5 hidden text-2xl font-bold lg:block">政策与隐私</h1>
      <div className="w-full">
        {/* Tab 切换：贴合内容宽度，靠左排布 */}
        <div className="flex w-fit gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
          {POLICY_DOCS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveId(d.id)}
              className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                d.id === activeId
                  ? 'bg-accent/10 text-accent'
                  : 'text-muted hover:bg-white/5'
              }`}
            >
              {d.tab}
            </button>
          ))}
        </div>

        {/* 文档正文 */}
        <article className="mt-4 rounded-2xl border border-line bg-surface p-5 lg:p-7">
          <h2 className="text-xl font-bold">{doc.title}</h2>
          <p className="mt-1 text-xs text-muted">{doc.effective}</p>

          <div className="mt-6 space-y-6">
            {doc.blocks.map((block) => (
              <section key={block.title}>
                <h3 className="text-sm font-semibold text-ink">{block.title}</h3>
                {block.paragraphs?.map((p, i) => (
                  <p key={i} className="mt-2 text-sm leading-relaxed text-muted">
                    {p}
                  </p>
                ))}
                {block.list && block.list.length > 0 && (
                  <ol className="mt-2 space-y-1.5">
                    {block.list.map((item, i) => (
                      <li key={i} className="flex gap-2 text-sm leading-relaxed text-muted">
                        <span className="shrink-0 text-accent">{i + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            ))}
          </div>

          <p className="mt-8 border-t border-line pt-4 text-xs text-muted/70">
            如对本页内容有疑问，可通过用户协议或隐私政策中的联系方式与我们联系。
          </p>
        </article>
      </div>
    </>
  )
}
