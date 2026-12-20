/**
 * 政策与隐私文档（英文版）：结构与 policies.ts 一致，内容对应翻译。
 * 与中文版同样为待法务审核的模板，联系方式、退款规则等须按实际情况填写。
 */
import type { PolicyDoc } from './policies'

const EFFECTIVE = 'December 19, 2026'
const CONTACT = 'support@example.com' // TODO: replace with the real support email

export const POLICY_DOCS_EN: PolicyDoc[] = [
  {
    id: 'terms',
    tab: 'Terms of Service',
    title: 'Terms of Service',
    effective: `Effective: ${EFFECTIVE}`,
    blocks: [
      {
        title: '1. About the Service',
        paragraphs: [
          'DramaPass ("the Platform") provides online browsing, playback, favorites, and related membership services for short dramas. These Terms are the legal agreement between you and the Platform regarding your use of the Service. By accessing or using the Service, you are deemed to have read and agreed to these Terms.',
          'The Service is for personal, non-commercial use only. Without written permission, you may not copy, distribute, publicly display, or use the Service content for any commercial purpose.',
        ],
      },
      {
        title: '2. User Accounts',
        paragraphs: [
          'Using features such as favorites and membership requires an account. You must provide accurate information and keep your credentials secure. You are responsible for losses caused by disclosed or shared credentials.',
          'If you suspect unauthorized use of your account, please contact us using the details below.',
        ],
      },
      {
        title: '3. User Conduct',
        paragraphs: ['You must not engage in any of the following while using the Service:'],
        list: [
          'Any conduct that violates laws, public order, or the rights of others;',
          'Bypassing, cracking, or interfering with playback or access restrictions by technical means;',
          'Bulk scraping, mirroring, or otherwise copying Platform content;',
          'Posting or spreading false information, or disrupting other users.',
        ],
      },
      {
        title: '4. Content Copyright',
        paragraphs: [
          'The short dramas and related content on the Platform are owned by their respective rights holders. You may watch only within the scope of authorization and may not download, repost, redistribute, or use the content for commercial purposes.',
        ],
      },
      {
        title: '5. Paid Services',
        paragraphs: [
          'Membership is a voluntary, non-mandatory purchase. Prices, validity, and benefits are as shown on the checkout page. After payment, membership takes effect from order confirmation and ends automatically upon expiry; you must renew to continue.',
          'This is a one-time purchase and does not auto-renew. See the Membership Terms for refund rules.',
        ],
      },
      {
        title: '6. Service Changes and Interruptions',
        paragraphs: [
          'The Platform may suspend part or all of the Service for maintenance, upgrades, or force majeure, and will notify you in advance where possible. The Platform is not liable for losses caused by force majeure, network failures, or third-party payment providers, to the extent permitted by law.',
        ],
      },
      {
        title: '7. Updates to These Terms',
        paragraphs: [
          'The Platform may update these Terms due to legal changes or business adjustments. Updated Terms take effect upon publication. Continued use of the Service constitutes acceptance of the updated Terms.',
        ],
      },
      {
        title: '8. Contact Us',
        paragraphs: [`If you have any questions about these Terms, please contact us at ${CONTACT}.`],
      },
    ],
  },
  {
    id: 'privacy',
    tab: 'Privacy Policy',
    title: 'Privacy Policy',
    effective: `Updated: ${EFFECTIVE}`,
    blocks: [
      {
        title: '1. Information We Collect',
        paragraphs: ['To provide and improve the Service, we may collect the following information:'],
        list: [
          'Account information: basic details such as your username provided at registration;',
          'Usage information: watch history, playback progress, favorites, and feedback;',
          'Device information: browser and system type, IP address, for security checks and troubleshooting;',
          'Transaction information: order number, plan, and payment status, returned by the payment provider as agreed.',
        ],
      },
      {
        title: '2. How We Use Information',
        paragraphs: [
          'We use the above information only for the following purposes: providing playback and resume, syncing your favorites, processing membership orders, responding to feedback, troubleshooting, and preventing fraud and abuse.',
          'We do not sell your personal information to third parties.',
        ],
      },
      {
        title: '3. Local Storage',
        paragraphs: [
          'To provide an offline resume experience, your watch history and playback progress are stored in your browser localStorage. Login credentials and part of your user profile are also stored locally. You can clear your browser data to delete this information, but your progress cannot be recovered afterward.',
        ],
      },
      {
        title: '4. Sharing and Third Parties',
        paragraphs: [
          'Payments are completed by third-party providers. We only receive the order status and do not access your payment password or full card details. Except as required by law or with your authorization, we do not disclose your personal information to third parties.',
        ],
      },
      {
        title: '5. Your Rights',
        paragraphs: [
          'You have the right to access, correct, or delete your personal information. To delete account-related data or withdraw consent, please contact us using the details below, and we will respond within the period required by law.',
        ],
      },
      {
        title: '6. Children',
        paragraphs: [
          'This Service is intended for adults aged 18 or over. If we discover that we have collected personal information from a minor without guardian consent, we will delete the relevant data promptly.',
        ],
      },
      {
        title: '7. Updates to This Policy',
        paragraphs: [
          'This Policy may be updated as the business changes. Updated content will be published on this page with a new update date.',
        ],
      },
      {
        title: '8. Contact Us',
        paragraphs: [`If you have any questions or complaints about this Policy, please contact us at ${CONTACT}.`],
      },
    ],
  },
  {
    id: 'membership',
    tab: 'Membership Terms',
    title: 'Membership Terms',
    effective: `Updated: ${EFFECTIVE}`,
    blocks: [
      {
        title: '1. Membership Benefits',
        paragraphs: [
          'Membership unlocks episodes marked as paid on the Platform. The exact watchable range is subject to what is actually displayed. Membership benefits are for your own account only and may not be shared or transferred.',
        ],
      },
      {
        title: '2. Subscription and Payment',
        paragraphs: [
          'You can choose a plan and place an order on the subscription page. Payment is completed by a third-party provider; once successful, the order status updates and membership takes effect immediately. Membership starts from order confirmation, with the duration depending on your chosen plan.',
        ],
      },
      {
        title: '3. No Auto-Renewal',
        paragraphs: [
          'Subscriptions are one-time purchases and do not auto-renew or charge before expiry. Benefits end automatically when membership expires; please renew to continue.',
        ],
      },
      {
        title: '4. Refund Policy',
        paragraphs: [
          'TODO (to be filled per actual business): digital goods generally are not eligible for no-reason refunds after payment; where the Platform cannot provide the service, a proportional refund for unused time may be arranged. Please specify clear refund conditions, channels, and timelines here.',
        ],
      },
      {
        title: '5. Changes to Benefits',
        paragraphs: [
          'Due to expiring licenses or business adjustments, the watchable range of some content may change. We will work to protect purchased membership benefits and, where necessary, compensate for unused time.',
        ],
      },
      {
        title: '6. Contact Us',
        paragraphs: [`For order or membership questions, please contact us at ${CONTACT} and include your order number.`],
      },
    ],
  },
]
