export type PlayerImage = { src: string; credit: string; license: string; sourceUrl: string };

// Real, named-player photos (Wikimedia Commons), stored locally for reliable loading.
// Only include confidently mapped images.
export const PLAYER_IMAGES: Record<string, PlayerImage> = {
  'Virat Kohli': {
    src: '/players/virat-kohli.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Virat_Kohli_in_PMO_New_Delhi.jpg',
  },
  'Rohit Sharma': {
    src: '/players/rohit-sharma.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Prime_Minister_Of_Bharat_Shri_Narendra_Modi_with_Rohit_Gurunath_Sharma_(Cropped).jpg',
  },
  'Jasprit Bumrah': {
    src: '/players/jasprit-bumrah.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jasprit_Bumrah_in_PMO_New_Delhi.jpg',
  },
  'Hardik Pandya': {
    src: '/players/hardik-pandya.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Hardik_Pandya_in_PMO_New_Delhi.jpg',
  },
  'Ravindra Jadeja': {
    src: '/players/ravindra-jadeja.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:PM_Shri_Narendra_Modi_with_Ravindra_Jadeja_(Cropped).jpg',
  },
  'KL Rahul': {
    src: '/players/kl-rahul.jpg',
    credit: 'Bollywood Hungama (CC BY 3.0), via Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:KL_Rahul_at_Femina_Miss_India_2018_Grand_Finale_(cropped).jpg',
  },
  'Suryakumar Yadav': {
    src: '/players/suryakumar-yadav.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Suryakumar_Yadav_in_PMO_New_Delhi.jpg',
  },
  'Rishabh Pant': {
    src: '/players/rishabh-pant.jpg',
    credit: 'NAPARAZZI (CC BY-SA 2.0), via Wikimedia Commons',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rishabh_Pant.jpg',
  },
  'Shubman Gill': {
    src: '/players/shubman-gill.jpg',
    credit: 'Blackcaps (CC BY 2.0), via Wikimedia Commons',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Shubman_Gill_2023_(cropped).jpg',
  },
  'Mohammed Siraj': {
    src: '/players/mohammed-siraj.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Prime_Minister_Of_Bharat_Shri_Narendra_Damodardas_Modi_with_Mohammad_Siraj_(Cropped).jpg',
  },
  'Kuldeep Yadav': {
    src: '/players/kuldeep-yadav.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kuldeep_Yadav_in_PMO_New_Delhi.jpg',
  },
  'Axar Patel': {
    src: '/players/axar-patel.jpg',
    credit: 'Prime Ministers Office (GODL-India), via Wikimedia Commons',
    license: 'GODL-India',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Axar_Patel_in_PMO_New_Delhi.jpg',
  },
  'Steve Smith': {
    src: '/players/steve-smith.jpg',
    credit: 'Eva Rinaldi (CC BY-SA 2.0), via Wikimedia Commons',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Steve_Smith_(cricketer),_2014_(cropped).jpg',
  },
  'David Warner': {
    src: '/players/david-warner.jpg',
    credit: 'Eva Rinaldi (CC BY-SA 2.0), via Wikimedia Commons',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:DAVID_WARNER_(11704782453).jpg',
  },
  'Pat Cummins': {
    src: '/players/pat-cummins.jpg',
    credit: 'NAPARAZZI (CC BY-SA 2.0), via Wikimedia Commons',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pat_Cummins_fielding_Ashes_2021_(cropped).jpg',
  },
  'Mitchell Starc': {
    src: '/players/mitchell-starc.jpg',
    credit: 'Rob Keating (CC BY 2.0), via Wikimedia Commons',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:2018.01.05.17.43.25-Usman_Khawaja_%26_Mitchell_Starc-4_(38812108194).jpg',
  },
  'Glenn Maxwell': {
    src: '/players/glenn-maxwell.jpg',
    credit: 'NDTV (CC BY 3.0), via Wikimedia Commons',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Glenn_Maxwell_3.jpg',
  },
  'Travis Head': {
    src: '/players/travis-head.jpg',
    credit: 'Rob Keating (CC BY 2.0), via Wikimedia Commons',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Travis_Head_bowling_at_Perth_Stadium,_First_Test_Australia_versus_West_Indies_2022_03.jpg',
  },
  'Josh Hazlewood': {
    src: '/players/josh-hazlewood.jpg',
    credit: 'Dan Himbrechts/AAP (CC BY 3.0 AU), via Wikimedia Commons',
    license: 'CC BY 3.0 AU',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Josh_Hazlewood_in_2017.jpg',
  },
  'Adam Zampa': {
    src: '/players/adam-zampa.jpg',
    credit: 'Nagraj (CC BY-SA 3.0), via Wikimedia Commons',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Adam_Zampa_2023.jpg',
  },
};

export function getPlayerImage(name?: string | null): PlayerImage | null {
  if (!name) return null;
  return PLAYER_IMAGES[name] || null;
}
