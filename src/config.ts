import type { Site, SocialObjects } from "./types";

export const SITE: Site = {
  website: "https://pedrosousa.me/",
  author: "Pedro Sousa",
  desc: "I build the content infrastructure behind large multilingual websites, and tools for data that outgrew its container.",
  title: "Pedro Sousa",
  ogImage: "psousa-dev-og-image.png",
  lightAndDarkMode: true,
  postPerPage: 3,
  postsArchivePerPage: 10,
  scheduledPostMargin: 15 * 60 * 1000, // 15 minutes
};

export const LOCALE = {
  lang: "en", // html lang code. Set this empty and default will be "en"
  langTag: ["en-EN"], // BCP 47 Language Tags. Set this empty [] to use the environment default
} as const;

export const LOGO_IMAGE = {
  enable: false,
  svg: false,
  width: 216,
  height: 46,
};

export const SOCIALS: SocialObjects = [
  {
    name: "GitHub",
    href: "https://github.com/pedrosousa13",
    linkTitle: `${SITE.title} on GitHub`,
    active: true,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/pedrosousa13/",
    linkTitle: `${SITE.title} on LinkedIn`,
    active: true,
  },
];
