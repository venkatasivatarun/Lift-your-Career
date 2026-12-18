import type { AppLanguage } from '../types';

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: 'English',
  te: 'తెలుగు',
  hi: 'हिन्दी',
};

type TranslationKeys = {
  navHome: string;
  navCareers: string;
  navResources: string;
  navOpportunities: string;
  navAbout: string;
  navLogin: string;
  navGetStarted: string;
  heroHeading: string;
  heroSubheading: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  problemHeading: string;
  solutionHeading: string;
  featuresHeading: string;
  impactHeading: string;
  welcomeBack: string;
  overviewTitle: string;
  journeyTitle: string;
  todayTasksTitle: string;
  analyticsTitle: string;
  tabDashboard: string;
  tabResources: string;
  tabCompass: string;
  tabSkills: string;
  tabRoadmap: string;
  tabProjects: string;
  tabOpportunities: string;
  tabPortfolio: string;
  tabMentor: string;
  tabCommunity: string;
  tabProfile: string;
  tabAdmin: string;
  signOut: string;
  markCompleted: string;
  completedLabel: string;
};

const DICTIONARY: Record<AppLanguage, TranslationKeys> = {
  en: {
    navHome: 'Home',
    navCareers: 'Explore Careers',
    navResources: 'Resources',
    navOpportunities: 'Opportunities',
    navAbout: 'About',
    navLogin: 'Login',
    navGetStarted: 'Get Started',
    heroHeading: 'Your Resources Are Everywhere. Your Career Path Starts Here.',
    heroSubheading:
      'Discover the right resources, learn how to use them, build practical skills and turn your ambitions into career opportunities.',
    heroPrimaryCta: 'Start Your Journey',
    heroSecondaryCta: 'Explore Features',
    problemHeading: 'Having Resources Is Not the Same as Knowing How to Use Them.',
    solutionHeading: 'From Scattered Links to Measurable Career Readiness',
    featuresHeading: 'Everything You Need to Turn Learning Into Real Skills',
    impactHeading: 'Every Student Deserves an Opportunity to Grow.',
    welcomeBack: 'Welcome back',
    overviewTitle: 'Career Overview',
    journeyTitle: 'My Career Journey',
    todayTasksTitle: "Today's Action Plan",
    analyticsTitle: 'Progress Analytics',
    tabDashboard: 'Dashboard',
    tabResources: 'Smart Resource Hub',
    tabCompass: 'Career Compass',
    tabSkills: 'Skill Gap Analyzer',
    tabRoadmap: 'My Roadmap',
    tabProjects: 'Practice & Project Lab',
    tabOpportunities: 'Opportunity Radar',
    tabPortfolio: 'Digital Portfolio',
    tabMentor: 'CareerLift Mentor',
    tabCommunity: 'Student Community',
    tabProfile: 'Profile & Settings',
    tabAdmin: 'Admin Console',
    signOut: 'Sign Out',
    markCompleted: 'Mark Completed',
    completedLabel: 'Completed',
  },
  te: {
    navHome: 'హోమ్',
    navCareers: 'కెరీర్ అన్వేషణ',
    navResources: 'వనరులు',
    navOpportunities: 'అవకాశాలు',
    navAbout: 'గురించి',
    navLogin: 'లాగిన్',
    navGetStarted: 'ప్రారంభించండి',
    heroHeading: 'వనరులు ఎక్కడైనా ఉన్నాయి. మీ కెరీర్ ప్రయాణం ఇక్కడే మొదలవుతుంది.',
    heroSubheading:
      'సరైన వనరులను కనుగొనండి, వాటిని సమర్థవంతంగా ఎలా ఉపయోగించాలో నేర్చుకోండి, ప్రాక్టికల్ నైపుణ్యాలను పెంచుకుని కెరీర్ అవకాశాలను అందిపుచ్చుకోండి.',
    heroPrimaryCta: 'మీ ప్రయాణాన్ని ప్రారంభించండి',
    heroSecondaryCta: 'ఫీచర్లు చూడండి',
    problemHeading: 'వనరులు ఉండటం వేరు, వాటిని సరిగ్గా ఉపయోగించడం తెలియడం వేరు.',
    solutionHeading: 'చెదిరిన లింకుల నుండి స్పష్టమైన కెరీర్ సిద్ధత వరకు',
    featuresHeading: 'నేర్చుకోవడాన్ని ప్రాక్టికల్ నైపుణ్యాలుగా మార్చే వేదిక',
    impactHeading: 'ప్రతి విద్యార్థికి ఎదిగే అవకాశం ఉండాలి.',
    welcomeBack: 'తిరిగి స్వాగతం',
    overviewTitle: 'కెరీర్ అవలోకనం',
    journeyTitle: 'నా కెరీర్ ప్రయాణం',
    todayTasksTitle: 'నేటి కార్యాచరణ ప్రణాళిక',
    analyticsTitle: 'పురోగతి విశ్లేషణ',
    tabDashboard: 'డ్యాష్‌బోర్డ్',
    tabResources: 'స్మార్ట్ రిసోర్స్ హబ్',
    tabCompass: 'కెరీర్ కంపాస్',
    tabSkills: 'స్కిల్ గ్యాప్ ఎనలైజర్',
    tabRoadmap: 'నా రోడ్‌మ్యాప్',
    tabProjects: 'ప్రాక్టీస్ & ప్రాజెక్ట్ ల్యాబ్',
    tabOpportunities: 'అవకాశాల రాడార్',
    tabPortfolio: 'డిజిటల్ పోర్ట్‌ఫోలియో',
    tabMentor: 'CareerLift మెంటర్',
    tabCommunity: 'విద్యార్థి కమ్యూనిటీ',
    tabProfile: 'ప్రొఫైల్ & సెట్టింగ్స్',
    tabAdmin: 'అడ్మిన్ కన్సోల్',
    signOut: 'సైన్ అవుట్',
    markCompleted: 'పూర్తయినట్లు గుర్తించండి',
    completedLabel: 'పూర్తయింది',
  },
  hi: {
    navHome: 'होम',
    navCareers: 'करियर खोजें',
    navResources: 'संसाधन',
    navOpportunities: 'अवसर',
    navAbout: 'परिचय',
    navLogin: 'लॉगिन',
    navGetStarted: 'शुरू करें',
    heroHeading: 'संसाधन हर जगह हैं। आपका करियर पथ यहीं से शुरू होता है।',
    heroSubheading:
      'सही संसाधन खोजें, उन्हें प्रभावी ढंग से उपयोग करना सीखें, व्यावहारिक कौशल बनाएं और अपने लक्ष्यों को करियर अवसरों में बदलें।',
    heroPrimaryCta: 'अपनी यात्रा शुरू करें',
    heroSecondaryCta: 'विशेषताएं देखें',
    problemHeading: 'संसाधन होना और उनका सही उपयोग करना दोनों अलग बातें हैं।',
    solutionHeading: 'बिखरे हुए लिंक से वास्तविक करियर तैयारी तक',
    featuresHeading: 'सीखने को व्यावहारिक कौशल में बदलने के लिए सब कुछ',
    impactHeading: 'हर छात्र को आगे बढ़ने का अवसर मिलना चाहिए।',
    welcomeBack: 'वापसी पर स्वागत है',
    overviewTitle: 'करियर अवलोकन',
    journeyTitle: 'मेरी करियर यात्रा',
    todayTasksTitle: 'आज की कार्य योजना',
    analyticsTitle: 'प्रगति विश्लेषण',
    tabDashboard: 'डैशबोर्ड',
    tabResources: 'स्मार्ट रिसोर्स हब',
    tabCompass: 'करियर कम्पास',
    tabSkills: 'स्किल गैप एनालाइज़र',
    tabRoadmap: 'मेरा रोडमैप',
    tabProjects: 'प्रैक्टिस और प्रोजेक्ट लैब',
    tabOpportunities: 'अवसर रडार',
    tabPortfolio: 'डिजिटल पोर्टफोलियो',
    tabMentor: 'CareerLift मेंटर',
    tabCommunity: 'छात्र समुदाय',
    tabProfile: 'प्रोफ़ाइल और सेटिंग्स',
    tabAdmin: 'एडमिन कंसोल',
    signOut: 'साइन आउट',
    markCompleted: 'पूर्ण चिह्नित करें',
    completedLabel: 'पूर्ण',
  },
};

export function t(lang: AppLanguage, key: keyof TranslationKeys): string {
  return DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key];
}
