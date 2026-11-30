// Rewarded-ad hook. No ad network is bundled: register one at startup, e.g.
//   registerAdProvider({ showRewarded: () => myNetwork.show() /* resolves true when watched */ })
// Until then, ad-powered buttons simply don't appear.
let provider = null

// Master switch for ad-reward UI that is not backed by a real ad network yet.
// Off until AdSense is approved; set VITE_ADS_REWARD_UI_ENABLED=true to turn it on.
export const adRewardUiEnabled = () => import.meta.env?.VITE_ADS_REWARD_UI_ENABLED === 'true'

export const registerAdProvider = p => { provider = p }
export const canShowRewardedAd = () => provider !== null

export async function showRewardedAd() {
  if (!provider) return false
  try { return Boolean(await provider.showRewarded()) } catch { return false }
}
