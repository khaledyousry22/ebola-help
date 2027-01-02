/**
 * Every official source cited on the site, in one place.
 *
 * Each source lists the language versions that the publisher itself
 * provides. Pages link to the reader's language when it exists, otherwise to
 * another version, labelled with its language.
 *
 * `published` is the date shown by the publisher (publication or last
 * update). `checked` is when we last opened the page and confirmed it still
 * says what we cite it for.
 */
import type { Locale } from '../i18n/locales';

export type PublisherId = 'who' | 'whoAfro' | 'cdc' | 'drcMoh' | 'africaCdc';

export interface SourceVersion {
  title: string;
  url: string;
}

export interface Source {
  publisher: PublisherId;
  versions: Partial<Record<Locale, SourceVersion>>;
  published: string;
  checked: string;
}

const WHO_FACT_SHEET = 'https://www.who.int/{lang}news-room/fact-sheets/detail/ebola-disease';
const whoFactSheet = (locale: Locale) =>
  WHO_FACT_SHEET.replace('{lang}', locale === 'en' ? '' : `${locale}/`);

export const SOURCES = {
  whoFactSheet: {
    publisher: 'who',
    versions: {
      en: { title: 'Ebola disease (fact sheet)', url: whoFactSheet('en') },
      ar: { title: 'مرض الإيبولا (صحيفة وقائع)', url: whoFactSheet('ar') },
      zh: { title: '埃博拉病（情况介绍）', url: whoFactSheet('zh') },
      fr: { title: 'Maladie d’Ebola (principaux repères)', url: whoFactSheet('fr') },
      ru: { title: 'Болезнь, вызванная вирусом Эбола (информационный бюллетень)', url: whoFactSheet('ru') },
      es: { title: 'Enfermedad por el virus del Ébola (nota descriptiva)', url: whoFactSheet('es') },
    },
    published: '2025-04-24',
    checked: '2026-11-19',
  },
  whoQuestions: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Ebola disease: questions and answers',
        url: 'https://www.who.int/news-room/questions-and-answers/item/ebola-virus-disease',
      },
    },
    published: '2025-12-11',
    checked: '2026-11-19',
  },
  whoDon619: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Disease Outbreak News: Ebola disease caused by Bundibugyo virus, Democratic Republic of the Congo',
        url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON619',
      },
    },
    published: '2026-10-08',
    checked: '2026-11-19',
  },
  whoPheic: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Epidemic of Ebola Disease caused by Bundibugyo virus in the Democratic Republic of the Congo and Uganda determined a public health emergency of international concern',
        url: 'https://www.who.int/news/item/17-05-2026-epidemic-of-ebola-disease-in-the-democratic-republic-of-the-congo-and-uganda-determined-a-public-health-emergency-of-international-concern',
      },
      fr: {
        title: 'L’épidémie de maladie d’Ebola due au virus Bundibugyo en Ouganda et en République démocratique du Congo constitue une urgence de santé publique de portée internationale',
        url: 'https://www.who.int/fr/news/item/17-05-2026-epidemic-of-ebola-disease-in-the-democratic-republic-of-the-congo-and-uganda-determined-a-public-health-emergency-of-international-concern',
      },
      es: {
        title: 'La epidemia de la enfermedad del Ébola causada por el virus de Bundibugyo en la República Democrática del Congo y Uganda ha sido declarada emergencia de salud pública de importancia internacional',
        url: 'https://www.who.int/es/news/item/17-05-2026-epidemic-of-ebola-disease-in-the-democratic-republic-of-the-congo-and-uganda-determined-a-public-health-emergency-of-international-concern',
      },
      ru: {
        title: 'Эпидемия болезни, вызванной эболавирусом Бундибугио, в Демократической Республике Конго и Уганде признана чрезвычайной ситуацией в области здравоохранения, имеющей международное значение',
        url: 'https://www.who.int/ru/news/item/17-05-2026-epidemic-of-ebola-disease-in-the-democratic-republic-of-the-congo-and-uganda-determined-a-public-health-emergency-of-international-concern',
      },
      zh: {
        title: '刚果民主共和国和乌干达本迪布焦病毒引发的埃博拉病流行已确定为国际关注的突发公共卫生事件',
        url: 'https://www.who.int/zh/news/item/17-05-2026-epidemic-of-ebola-disease-in-the-democratic-republic-of-the-congo-and-uganda-determined-a-public-health-emergency-of-international-concern',
      },
    },
    published: '2026-05-17',
    checked: '2026-11-19',
  },
  whoTreatmentTrial: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Patient enrolment begins in a scientific trial to identify the first effective treatments for Bundibugyo virus disease',
        url: 'https://www.who.int/news/item/02-07-2026-patient-enrolment-begins-in-a-scientific-trial-to-identify-the-first-effective-treatments-for-bundibugyo-virus-disease',
      },
      fr: {
        title: 'Le processus d’inclusion des patients débute dans le cadre d’un essai scientifique visant à identifier les premiers traitements efficaces contre la maladie à virus Bundibugyo',
        url: 'https://www.who.int/fr/news/item/02-07-2026-patient-enrolment-begins-in-a-scientific-trial-to-identify-the-first-effective-treatments-for-bundibugyo-virus-disease',
      },
      es: {
        title: 'Se abre la inscripción de pacientes en un ensayo científico para determinar los primeros tratamientos eficaces contra la enfermedad por el virus de Bundibugyo',
        url: 'https://www.who.int/es/news/item/02-07-2026-patient-enrolment-begins-in-a-scientific-trial-to-identify-the-first-effective-treatments-for-bundibugyo-virus-disease',
      },
      ru: {
        title: 'Открыт набор пациентов для участия в клиническом исследовании для определения первых эффективных методов лечения болезни, вызванной вирусом Бундибугио',
        url: 'https://www.who.int/ru/news/item/02-07-2026-patient-enrolment-begins-in-a-scientific-trial-to-identify-the-first-effective-treatments-for-bundibugyo-virus-disease',
      },
      zh: {
        title: '为确定本迪布焦病毒病有效疗法启动科学试验并开始招募患者',
        url: 'https://www.who.int/zh/news/item/02-07-2026-patient-enrolment-begins-in-a-scientific-trial-to-identify-the-first-effective-treatments-for-bundibugyo-virus-disease',
      },
    },
    published: '2026-07-02',
    checked: '2026-11-19',
  },
  whoVaccineAdvisoryGroup: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Third meeting of the WHO Technical Advisory Group on candidate vaccine prioritization (TAG-CVP) for Bundibugyo virus disease outbreak response: meeting report',
        url: 'https://www.who.int/publications/i/item/B09865',
      },
    },
    published: '2026-07-31',
    checked: '2026-11-19',
  },
  afroUgandaEnd: {
    publisher: 'whoAfro',
    versions: {
      en: {
        title: 'Uganda ends Ebola outbreak following completion of 42-day countdown',
        url: 'https://www.afro.who.int/countries/uganda/news/uganda-ends-ebola-outbreak-following-completion-42-day-countdown',
      },
    },
    published: '2026-08-27',
    checked: '2026-11-19',
  },
  afroNigeria: {
    publisher: 'whoAfro',
    versions: {
      en: {
        title: 'Nigeria confirms imported case of Ebola Bundibugyo virus disease',
        url: 'https://www.afro.who.int/countries/nigeria/news/nigeria-confirms-imported-case-ebola-bundibugyo-virus-disease',
      },
    },
    published: '2026-10-20',
    checked: '2026-11-19',
  },
  afroRapidResponse: {
    publisher: 'whoAfro',
    versions: {
      en: {
        title: 'How Rapid Response Teams are reinforcing Ebola response',
        url: 'https://www.afro.who.int/countries/democratic-republic-of-congo/news/how-rapid-response-teams-are-reinforcing-ebola-response',
      },
      fr: {
        title: 'Les équipes d’intervention rapide renforcent la réponse à Ebola',
        url: 'https://www.afro.who.int/fr/countries/democratic-republic-of-congo/news/les-equipes-dintervention-rapide-renforcent-la-reponse-ebola',
      },
    },
    published: '2026-12-28',
    checked: '2026-12-31',
  },
  afroSitrep31: {
    publisher: 'whoAfro',
    versions: {
      en: {
        title: 'Bundibugyo virus disease outbreak: Weekly External Situation Report 31, data as of 13 December 2026',
        url: 'https://www.afro.who.int/countries/democratic-republic-of-congo/publication/who-afro-situation-report-ebola-virus-disease-outbreak-drc-kenya-nigeria-06-31',
      },
    },
    published: '2026-12-24',
    checked: '2026-12-31',
  },
  whoDon622: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Disease Outbreak News: Ebola disease caused by Bundibugyo virus, Democratic Republic of the Congo, Kenya and Nigeria',
        url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON622',
      },
    },
    published: '2026-10-23',
    checked: '2026-11-19',
  },
  whoErveboGuidance: {
    publisher: 'who',
    versions: {
      en: {
        title: 'WHO emergency guidance on the use of licensed Ebola vaccine during Bundibugyo virus disease outbreak: interim guidance, 29 December 2026',
        url: 'https://iris.who.int/handle/10665/388401',
      },
    },
    published: '2026-12-29',
    checked: '2026-12-31',
  },
  whoVaccineTrials: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Two new candidate vaccines to join Ebola trial as treatment research advances',
        url: 'https://www.who.int/news/item/04-11-2026-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
      fr: {
        title: 'Deux nouveaux vaccins candidats rejoignent l’essai sur la maladie d’Ebola dans un contexte de progrès de la recherche en matière de traitement',
        url: 'https://www.who.int/fr/news/item/04-11-2026-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
      es: {
        title: 'Un ensayo incorporará dos nuevas vacunas experimentales contra el ébola, mientras continúa la investigación sobre tratamientos',
        url: 'https://www.who.int/es/news-room/04-11-2026-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
      ru: {
        title: 'Исследования вакцин и препаратов против эболавирусной инфекции: в испытание включат две новые вакцины-кандидата',
        url: 'https://www.who.int/ru/news-room/04-11-2026-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
      ar: {
        title: 'إدراج لقاحين تجريبيين جديدين في تجربة لقاحات الإيبولا إبّان إحراز التقدم في البحوث المتعلّقة بالعلاج',
        url: 'https://www.who.int/ar/news-room/24-05-1448-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
      zh: {
        title: '埃博拉治疗研究取得进展，两款新候选疫苗将加入试验',
        url: 'https://www.who.int/zh/news/item/04-11-2026-two-new-candidate-vaccines-to-join-ebola-trial-as-treatment-research-advances',
      },
    },
    published: '2026-11-04',
    checked: '2026-11-19',
  },
  africaCdcQatar: {
    publisher: 'africaCdc',
    versions: {
      en: {
        title: 'Africa CDC Welcomes Qatar’s Decision to Lift Ebola-Related Travel and Visa Restrictions on Uganda',
        url: 'https://africacdc.org/news-item/africa-cdc-welcomes-qatars-decision-to-lift-ebola-related-travel-and-visa-restrictions-on-uganda/',
      },
    },
    published: '2026-11-26',
    checked: '2026-11-30',
  },
  africaCdcKenyaEnd: {
    publisher: 'africaCdc',
    versions: {
      en: {
        title: 'Kenya Ends Ebola Outbreak as Africa CDC Commends Response',
        url: 'https://africacdc.org/news-item/kenya-ends-ebola-outbreak-as-africa-cdc-commends-response/',
      },
    },
    published: '2026-12-23',
    checked: '2026-12-24',
  },
  africaCdcDrcMission: {
    publisher: 'africaCdc',
    versions: {
      en: {
        title: 'Africa CDC and WHO High-Level Joint Mission Supports the DRC Government in Strengthening Ebola Response Coordination and Scaling Up the Village-Centered Response',
        url: 'https://africacdc.org/news-item/africa-cdc-and-who-high-level-joint-mission-supports-the-drc-government-in-strengthening-ebola-response-coordination-and-scaling-up-the-village-centered-response/',
      },
    },
    published: '2026-12-21',
    checked: '2026-12-24',
  },
  africaCdcNigeriaEnd: {
    publisher: 'africaCdc',
    versions: {
      en: {
        title: 'Nigeria Declared Ebola-Free: A Victory for Preparedness and Continental Solidarity',
        url: 'https://africacdc.org/news-item/nigeria-declared-ebola-free-a-victory-for-preparedness-and-continental-solidarity/',
      },
    },
    published: '2026-12-07',
    checked: '2026-12-12',
  },
  africaCdcKenya: {
    publisher: 'africaCdc',
    versions: {
      en: {
        title: 'Africa CDC Stands with Kenya, Calls for Lifting of Unjustified Ebola Travel Restrictions',
        url: 'https://africacdc.org/news-item/africa-cdc-stands-with-kenya-calls-for-lifting-of-unjustified-ebola-travel-restrictions/',
      },
      fr: {
        title: 'Africa CDC solidaire du Kenya, appelle à la levée des restrictions de voyage injustifiées liées à Ebola',
        url: 'https://africacdc.org/news-item/africa-cdc-solidaire-du-kenya-appelle-a-la-levee-des-restrictions-de-voyage-injustifiees-liees-a-ebola/',
      },
    },
    published: '2026-11-03',
    checked: '2026-11-19',
  },
  whoUpdatedRecommendations: {
    publisher: 'who',
    versions: {
      en: {
        title: 'WHO issues updated Ebola response recommendations, calling for improved security and accelerated research',
        url: 'https://www.who.int/news/item/27-11-2026-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
      fr: {
        title: 'L’OMS actualise ses recommandations relatives à la riposte à la maladie d’Ebola et appelle à renforcer la sécurité et à accélérer la recherche',
        url: 'https://www.who.int/fr/news/item/27-11-2026-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
      es: {
        title: 'La OMS publica recomendaciones actualizadas sobre la respuesta al ébola y pide reforzar la seguridad y acelerar la investigación',
        url: 'https://www.who.int/es/news/item/27-11-2026-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
      ru: {
        title: 'ВОЗ обновила рекомендации по борьбе с эболавирусной инфекцией, подчеркнув необходимость укрепления безопасности и ускорения исследований',
        url: 'https://www.who.int/ru/news/item/27-11-2026-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
      zh: {
        title: '世卫组织发布最新埃博拉疫情应对建议，呼吁加强安全措施并加快相关研究',
        url: 'https://www.who.int/zh/news/item/27-11-2026-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
      ar: {
        title: 'منظمة الصحة العالمية تصدر توصيات محدّثة بشأن الاستجابة لوباء الإيبولا، وتدعو إلى تحسين الوضع الأمني وتسريع وتيرة البحوث',
        url: 'https://www.who.int/ar/news/item/17-06-1448-who-issues-updated-ebola-response-recommendations--calling-for-improved-security-and-accelerated-research',
      },
    },
    published: '2026-11-27',
    checked: '2026-12-04',
  },
  whoDgDrcVisit: {
    publisher: 'who',
    versions: {
      en: {
        title: 'WHO chief concludes DR Congo visit with urgent appeal for peace to stop Ebola',
        url: 'https://www.who.int/news/item/20-12-2026-who-chief-concludes-dr-congo-visit-with-urgent-appeal-for-peace-to-stop-ebola',
      },
      es: {
        title: 'El Director General de la OMS concluye su visita a la República Democrática del Congo haciendo un llamamiento urgente a la paz para detener el ébola',
        url: 'https://www.who.int/es/news/item/20-12-2026-who-chief-concludes-dr-congo-visit-with-urgent-appeal-for-peace-to-stop-ebola',
      },
      ru: {
        title: 'Завершая визит в ДРК, глава ВОЗ призвал восстановить мир для прекращения эпидемии эболавирусной инфекции',
        url: 'https://www.who.int/ru/news/item/20-12-2026-who-chief-concludes-dr-congo-visit-with-urgent-appeal-for-peace-to-stop-ebola',
      },
      zh: {
        title: '世卫组织总干事结束对刚果民主共和国的访问，紧急呼吁实现和平以遏制埃博拉疫情',
        url: 'https://www.who.int/zh/news/item/20-12-2026-who-chief-concludes-dr-congo-visit-with-urgent-appeal-for-peace-to-stop-ebola',
      },
    },
    published: '2026-12-20',
    checked: '2026-12-24',
  },
  whoDgUganda: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Statement by WHO Director-General, Dr Tedros Adhanom Ghebreyesus, after meeting Ugandan Vice President Jessica Alupo',
        url: 'https://www.who.int/news/item/21-12-2026-statement-by-who-director-general--dr-tedros-adhanom-ghebreyesus--after-meeting-ugandan-vice-president-jessica-alupo',
      },
      es: {
        title: 'Declaración del Director General de la OMS, Dr. Tedros Adhanom Ghebreyesus, tras reunirse con la Vicepresidenta de Uganda, Jessica Alupo',
        url: 'https://www.who.int/es/news/item/21-12-2026-statement-by-who-director-general--dr-tedros-adhanom-ghebreyesus--after-meeting-ugandan-vice-president-jessica-alupo',
      },
      ru: {
        title: 'Заявление Генерального директора ВОЗ д-ра Тедроса Адханома Гебрейесуса по итогам встречи с вице-президентом Уганды Джессикой Алупо',
        url: 'https://www.who.int/ru/news/item/21-12-2026-statement-by-who-director-general--dr-tedros-adhanom-ghebreyesus--after-meeting-ugandan-vice-president-jessica-alupo',
      },
    },
    published: '2026-12-21',
    checked: '2026-12-24',
  },
  whoDon636: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Disease Outbreak News: Ebola disease caused by Bundibugyo virus, Democratic Republic of the Congo (2026-DON636)',
        url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON636',
      },
    },
    published: '2026-12-18',
    checked: '2026-12-31',
  },
  whoDon630: {
    publisher: 'who',
    versions: {
      en: {
        title: 'Disease Outbreak News: Ebola disease caused by Bundibugyo virus, Democratic Republic of the Congo, Kenya and Nigeria (2026-DON630)',
        url: 'https://www.who.int/emergencies/disease-outbreak-news/item/2026-DON630',
      },
    },
    published: '2026-11-20',
    checked: '2026-11-27',
  },
  // The ministry's latest daily report: the figures job (scripts/outbreak/)
  // rewrites the title, address and dates each time it publishes figures
  // from a new report. Situation updates cite numbered reports instead.
  drcSitrep: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la maladie à virus Ebola, SitRep N°231 (31 décembre 2026)',
        url: 'https://insp.cd/sitrep-n231-mve-bdbv-31-12-2026/',
      },
    },
    published: '2027-01-01',
    checked: '2027-01-02',
  },
  drcSitrep228: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°228 (28 décembre 2026)',
        url: 'https://insp.cd/sitrep-n228-mve-bdbv-28-12-2026/',
      },
    },
    published: '2026-12-29',
    checked: '2026-12-31',
  },
  drcSitrep227: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°227 (27 décembre 2026)',
        url: 'https://insp.cd/sitrep-n227-mve-bdbv-27-12-2026/',
      },
    },
    published: '2026-12-28',
    checked: '2026-12-31',
  },
  drcSitrep226: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°226 (26 décembre 2026)',
        url: 'https://insp.cd/sitrep-n226-mve-bdbv-26-12-2026/',
      },
    },
    published: '2026-12-27',
    checked: '2026-12-31',
  },
  drcSitrep225: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°225 (25 décembre 2026)',
        url: 'https://insp.cd/sitrep-n225-mve-bdbv-25-12-2026/',
      },
    },
    published: '2026-12-26',
    checked: '2026-12-31',
  },
  drcSitrep224: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°224 (24 décembre 2026)',
        url: 'https://insp.cd/sitrep-n224-mve-bdbv-24-12-2026/',
      },
    },
    published: '2026-12-25',
    checked: '2026-12-31',
  },
  drcSitrep223: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°223 (23 décembre 2026)',
        url: 'https://insp.cd/sitrep-n223-mve-bdbv-23-12-2026/',
      },
    },
    published: '2026-12-24',
    checked: '2026-12-28',
  },
  drcSitrep222: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°222 (22 décembre 2026)',
        url: 'https://insp.cd/sitrep-n222-mve-bdbv-22-12-2026/',
      },
    },
    published: '2026-12-23',
    checked: '2026-12-24',
  },
  drcSitrep221: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°221 (21 décembre 2026)',
        url: 'https://insp.cd/sitrep-n221-mve-bdbv-21-12-2026/',
      },
    },
    published: '2026-12-22',
    checked: '2026-12-24',
  },
  drcSitrep220: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°220 (20 décembre 2026)',
        url: 'https://insp.cd/sitrep-n220-mve-bdbv-20-12-2026/',
      },
    },
    published: '2026-12-21',
    checked: '2026-12-31',
  },
  drcSitrep219: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°219 (19 décembre 2026)',
        url: 'https://insp.cd/sitrep-n219-mve-bdbv-19-12-2026/',
      },
    },
    published: '2026-12-20',
    checked: '2026-12-24',
  },
  drcSitrep217: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°217 (17 décembre 2026)',
        url: 'https://insp.cd/sitrep-n217-mve-bdbv-17-12-2026/',
      },
    },
    published: '2026-12-18',
    checked: '2026-12-22',
  },
  drcSitrep215: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°215 (15 décembre 2026)',
        url: 'https://insp.cd/sitrep-n215-mve-bdbv-15-12-2026/',
      },
    },
    published: '2026-12-16',
    checked: '2026-12-22',
  },
  drcSitrep201: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°201 (1er décembre 2026)',
        url: 'https://insp.cd/sitrep-n201-mve-bdbv-01-12-2026/',
      },
    },
    published: '2026-12-02',
    checked: '2026-12-04',
  },
  drcSitrep197: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°197 (27 novembre 2026)',
        url: 'https://insp.cd/sitrep-n197-mve-bdbv-27-11-2026/',
      },
    },
    published: '2026-11-28',
    checked: '2026-11-29',
  },
  drcSitrep194: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°194 (24 novembre 2026)',
        url: 'https://insp.cd/sitrep-n194-mve-bdbv-24-11-2026/',
      },
    },
    published: '2026-11-25',
    checked: '2026-11-27',
  },
  drcSitrep187: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°187 (17 novembre 2026)',
        url: 'https://insp.cd/sitrep-n187-mve-bdbv-17-11-2026/',
      },
    },
    published: '2026-11-18',
    checked: '2026-11-27',
  },
  drcSitrep166: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°166 (27 octobre 2026)',
        url: 'https://insp.cd/sitrep-n166-mve-bdbv-27-10-2026/',
      },
    },
    published: '2026-10-28',
    checked: '2026-11-19',
  },
  drcSitrep173: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°173 (3 novembre 2026)',
        url: 'https://insp.cd/sitrep-n173-mve-bdbv-03-11-2026/',
      },
    },
    published: '2026-11-04',
    checked: '2026-11-19',
  },
  drcSitrep158: {
    publisher: 'drcMoh',
    versions: {
      fr: {
        title: 'Rapport de situation de la 17e épidémie de la maladie à virus Ebola, SitRep N°158 (19 octobre 2026)',
        url: 'https://insp.cd/sitrep-n158-mve-bdbv-19-10-2026/',
      },
    },
    published: '2026-10-20',
    checked: '2026-11-19',
  },
  cdcBasics: {
    publisher: 'cdc',
    versions: {
      en: { title: 'Ebola Disease Basics', url: 'https://www.cdc.gov/ebola/about/index.html' },
      es: {
        title: 'Información básica sobre la enfermedad del Ébola',
        url: 'https://www.cdc.gov/ebola/es/about/index.html',
      },
    },
    published: '2026-06-02',
    checked: '2026-11-19',
  },
  cdcSpread: {
    publisher: 'cdc',
    versions: {
      en: { title: 'How Ebola Disease Spreads', url: 'https://www.cdc.gov/ebola/causes/index.html' },
      es: {
        title: 'Cómo se propaga la enfermedad del Ébola',
        url: 'https://www.cdc.gov/ebola/es/causes/como-se-propaga-la-enfermedad-del-ebola.html',
      },
    },
    published: '2026-06-02',
    checked: '2026-11-19',
  },
  cdcSymptoms: {
    publisher: 'cdc',
    versions: {
      en: {
        title: 'Signs and Symptoms of Ebola Disease',
        url: 'https://www.cdc.gov/ebola/signs-symptoms/index.html',
      },
      es: {
        title: 'Signos y síntomas de la enfermedad del Ébola',
        url: 'https://www.cdc.gov/ebola/es/signs-symptoms/signos-y-sintomas-de-la-enfermedad-del-ebola.html',
      },
    },
    published: '2024-04-23',
    checked: '2026-11-19',
  },
  cdcVaccine: {
    publisher: 'cdc',
    versions: {
      en: {
        title: 'Ebola Vaccine Product Information',
        url: 'https://www.cdc.gov/ebola/hcp/vaccines/index.html',
      },
    },
    published: '2025-01-30',
    checked: '2026-11-19',
  },
  cdcSituation: {
    publisher: 'cdc',
    versions: {
      en: {
        title: 'Ebola Outbreak: Current Situation',
        url: 'https://www.cdc.gov/ebola/situation-summary/index.html',
      },
    },
    published: '2026-12-19',
    checked: '2026-12-21',
  },
} as const satisfies Record<string, Source>;

export type SourceId = keyof typeof SOURCES;

export function isSourceId(value: string): value is SourceId {
  return value in SOURCES;
}

/**
 * The version of a source to show a reader: their own language if the
 * publisher offers it, otherwise English, otherwise the first available one.
 */
export function sourceVersionFor(
  id: SourceId,
  locale: Locale,
): SourceVersion & { lang: Locale } {
  const versions: Partial<Record<Locale, SourceVersion>> = SOURCES[id].versions;
  const order: Locale[] = [locale, 'en', ...(Object.keys(versions) as Locale[])];
  for (const lang of order) {
    const version = versions[lang];
    if (version) return { ...version, lang };
  }
  throw new Error(`Source ${id} has no versions`);
}
