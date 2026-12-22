/** Site-wide settings. */

export const SITE_URL = 'https://ebola.help';

/** GitHub repository holding the site and its data. The editing page saves here. */
export const REPOSITORY = 'khaledyousry22/ebola-help';

/** Where readers can support the site. Linked from every footer, the About page and the editorial policy. */
export const PATREON_URL = 'https://www.patreon.com/c/ebolahelp/membership';

/** Ebola.help on social media. Linked from every footer. */
export const SOCIAL_LINKS = [
  { name: 'X', url: 'https://x.com/ebolahelpx' },
  { name: 'Facebook', url: 'https://www.facebook.com/ebolahelpfb' },
  { name: 'Instagram', url: 'https://www.instagram.com/ebola.help.ig/' },
] as const;

/**
 * Languages shared on social media. /feeds/social.xml lists official news and
 * the situation updates in these languages, and a posting service turns each new
 * entry into a Facebook post (see SOCIAL.md).
 */
export const SOCIAL_FEED_LOCALES = ['en', 'fr'] as const;

/** Where visitors report wrong phone numbers or other errors. Shown in every footer. */
export const CONTACT_EMAIL = 'wrongnumber@ebola.help';

/** Time this copy of the site was built. Shown as "Last updated" in every footer. */
export const BUILD_TIME = new Date();

/**
 * Google AdSense. Ads appear only where an <AdSlot> is placed: the home
 * page, the situation updates, the figures page and the map. Never on health
 * advice, helplines, country pages, About or the language picker, and not on
 * the news lists: they are headlines linking to other websites, and Google
 * does not want ads on pages without the publisher's own content.
 * Set enabled to false to remove every ad from the site.
 */
export const ADS = {
  enabled: true,
  client: 'ca-pub-6667226078449577',
  slot: '8499220315',
} as const;

/**
 * Ezoic (ezoic.com), applying through its Incubator Program for smaller sites.
 * Ezoic's consent window and scripts load at the top of the <head> of the
 * pages that carry an ad slot (home, updates, figures, map) and nowhere else, as Ezoic
 * requires (never delayed). Ezoic shows no ads of its own yet: AdSense keeps
 * filling the ad slots until Ezoic accepts the site. Ezoic's consent window
 * is certified by Google, so AdSense uses the same consent answers.
 * Set enabled to false to remove Ezoic's scripts.
 */
export const EZOIC = {
  enabled: true,
} as const;

/**
 * Short extracts under news headlines. Off while the site shows ads: WHO's
 * website terms allow extracts only for non-commercial use, and news feeds'
 * terms vary. Headline, source, date and link are shown either way.
 */
export const NEWS_EXCERPTS = !ADS.enabled;
