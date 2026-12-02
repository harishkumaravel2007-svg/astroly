import { AppLanguage, ModuleKey } from '../types/astro';

export interface TranslationSet {
  appTitle: string;
  tagline: string;
  edition: string;
  nav: Record<ModuleKey, string>;
  common: {
    searchPlaceholder: string;
    newJathagam: string;
    voice: string;
    signOut: string;
    signIn: string;
    email: string;
    password: string;
    calculate: string;
    calculating: string;
    save: string;
    update: string;
    delete: string;
    cancel: string;
    confirm: string;
    print: string;
    exportPdf: string;
    loading: string;
    noData: string;
    alertsTitle: string;
    date: string;
    location: string;
    method: string;
    ayanamsa: string;
    vakyaLabel: string;
    drikLabel: string;
  };
  login: {
    subtitle: string;
    quickRole: string;
    authenticating: string;
    button: string;
  };
  dashboard: {
    heroTitle: string;
    sunrise: string;
    sunset: string;
    moonrise: string;
    moonset: string;
    tamilMonth: string;
    tamilYear: string;
    paksham: string;
    moonSign: string;
    sunSign: string;
    dailyEssentials: string;
    openFullPanchangam: string;
    timelineTitle: string;
    planetaryTitle: string;
    summaryTitle: string;
    transitAlertTitle: string;
    recentCustomers: string;
    recentHoroscopes: string;
    viewAll: string;
    cards: string[];
  };
  panchangam: {
    title: string;
    subtitle: string;
    dailyTab: string;
    monthlyTab: string;
    annualTab: string;
    tamilCalendar: string;
    panchaAngas: string;
    auspiciousWindows: string;
    discrepancyTitle: string;
    reloadMonth: string;
    reloadYear: string;
  };
  jathagam: {
    title: string;
    subtitle: string;
    nativeName: string;
    gender: string;
    dob: string;
    birthTime: string;
    birthPlace: string;
    generateBtn: string;
    rasiChart: string;
    divisionalChart: string;
    planetaryTable: string;
    dashaTitle: string;
  };
  marriage: {
    title: string;
    subtitle: string;
    brideDetails: string;
    groomDetails: string;
    evaluateBtn: string;
    evaluating: string;
    verdictLabel: string;
    tenPoruthamTitle: string;
    kujaDosham: string;
    seventhHouse: string;
  };
  predictions: {
    title: string;
    subtitle: string;
    refreshBtn: string;
    selectFirst: string;
    confidence: string;
    period: string;
    supportingFactors: string;
    conflicting: string;
  };
  customers: {
    title: string;
    subtitle: string;
    addTitle: string;
    editTitle: string;
    saveBtn: string;
    updateBtn: string;
    searchBtn: string;
    confirmDelete: string;
  };
  reports: {
    title: string;
    subtitle: string;
    openReprint: string;
    empty: string;
  };
  settings: {
    title: string;
    signedInAs: string;
    createUserTitle: string;
    createUserBtn: string;
    backupTitle: string;
    backupBtn: string;
    usersTitle: string;
    auditTitle: string;
  };
  voice: {
    title: string;
    tapToSpeak: string;
    listening: string;
    confirmRequired: string;
    confirmProceed: string;
    placeholder: string;
    run: string;
    defaultFeedback: string;
  };
  ai: {
    title: string;
    greeting: string;
    placeholder: string;
    ask: string;
    analyzing: string;
    listen: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationSet> = {
  en: {
    appTitle: 'VAKYA ASTRO',
    tagline: 'Ancient Wisdom. Intelligent Astrology.',
    edition: 'Professional Edition',
    nav: {
      dashboard: 'Dashboard',
      panchangam: 'Daily Panchangam',
      jathagam: 'Jathagam',
      marriage: 'Marriage Matching',
      predictions: 'Horoscope Predictions',
      dasha: 'Dasha & Bhukti',
      transit: 'Transit / Gochara',
      muhurtham: 'Muhurtham',
      prasannam: 'Prasannam',
      ashtakavarga: 'Ashtakavarga',
      'yoga-dosha': 'Yogam & Dosham',
      numerology: 'Numerology',
      vastu: 'Vastu',
      chat: 'Astrology Chat Assistant',
      reports: 'Reports & PDF Library',
      customers: 'Customer Records',
      settings: 'Settings',
    },
    common: {
      searchPlaceholder: 'Search customers, charts, reports...',
      newJathagam: 'New Jathagam',
      voice: 'Voice',
      signOut: 'Sign Out',
      signIn: 'Sign In',
      email: 'Email Address',
      password: 'Password',
      calculate: 'Calculate',
      calculating: 'Calculating...',
      save: 'Save',
      update: 'Update',
      delete: 'Delete',
      cancel: 'Cancel',
      confirm: 'Confirm',
      print: 'Print',
      exportPdf: 'Export PDF',
      loading: 'Loading...',
      noData: 'No records found.',
      alertsTitle: 'Astrology Alerts',
      date: 'Date',
      location: 'Location',
      method: 'Calculation Method',
      ayanamsa: 'Ayanamsa',
      vakyaLabel: 'Vakya Panchangam (Primary)',
      drikLabel: 'Drik Ganitha (Astronomical)',
    },
    login: {
      subtitle: 'PROFESSIONAL EDITION • ANCIENT WISDOM. INTELLIGENT ASTROLOGY.',
      quickRole: 'Quick Role Access (Demo Password: Vakya@2026)',
      authenticating: 'Authenticating...',
      button: 'Sign In to VAKYA ASTRO',
    },
    dashboard: {
      heroTitle: 'VAKYA ASTRO – Professional Edition',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      moonrise: 'Moonrise',
      moonset: 'Moonset',
      tamilMonth: 'Tamil Month',
      tamilYear: 'Tamil Year',
      paksham: 'Paksham',
      moonSign: 'Moon Sign',
      sunSign: 'Sun Sign',
      dailyEssentials: 'Daily Panchangam Essentials',
      openFullPanchangam: 'Open Full Vakya Panchangam',
      timelineTitle: '24-Hour Daily Muhurtham & Kalam Timeline',
      planetaryTitle: "Today's Planetary Positions",
      summaryTitle: "Today's Summary & Observances",
      transitAlertTitle: 'Transit & Chandrashtamam Alert',
      recentCustomers: 'Recent Customer Records',
      recentHoroscopes: 'Recently Generated Horoscopes',
      viewAll: 'View All',
      cards: [
        '1. Tithi', '2. Varam', '3. Nakshatram', '4. Yogam',
        '5. Karanam', '6. Chandrashtamam', '7. Rahu Kalam', '8. Yamagandam',
        '9. Kuligai', '10. Abhijit Muhurtham', '11. Durmuhurtham', '12. Amrita Kalam',
      ],
    },
    panchangam: {
      title: 'Vakya Panchangam',
      subtitle: 'Primary: Vakya Tradition (Surya Siddhanta / Vakyakarana) • Separate Drik Ganitha Engine',
      dailyTab: 'Daily Panchangam',
      monthlyTab: 'Monthly Panchangam',
      annualTab: 'Annual Festivals & Observances',
      tamilCalendar: 'Tamil Calendar',
      panchaAngas: 'Five Panchangam Limbs',
      auspiciousWindows: 'Auspicious & Inauspicious Windows',
      discrepancyTitle: 'Vakya vs Drik Calculation Discrepancy Report',
      reloadMonth: 'Reload Month',
      reloadYear: 'Reload Year',
    },
    jathagam: {
      title: 'Jathagam Generator',
      subtitle: 'Rasi, Navamsa, D1–D60 Vargas, 12 Houses, Dasha/Bhukti/Antara, Ashtakavarga & Shadbala',
      nativeName: 'Native Name',
      gender: 'Gender',
      dob: 'Date of Birth',
      birthTime: 'Exact Birth Time',
      birthPlace: 'Birthplace',
      generateBtn: 'Generate & Save Jathagam',
      rasiChart: 'RASI CHART (D1)',
      divisionalChart: 'Divisional Chart (Varga D1–D60)',
      planetaryTable: 'Planetary Positions, Dignity & Shadbala',
      dashaTitle: 'Vimshottari Dasha, Bhukti & Antara',
    },
    marriage: {
      title: 'Marriage Matching (10 Porutham)',
      subtitle: 'Traditional 10 Porutham, Rajju, Vedhai, Kuja Dosham, 7th House, Venus/Jupiter & Dasha Compatibility',
      brideDetails: 'Bride Details',
      groomDetails: 'Groom Details',
      evaluateBtn: 'Evaluate 10 Porutham & Horoscope Compatibility',
      evaluating: 'Evaluating Compatibility...',
      verdictLabel: 'Traditional Assessment Verdict',
      tenPoruthamTitle: 'Traditional 10 Porutham Analysis',
      kujaDosham: 'Kuja / Mars Dosham',
      seventhHouse: '7th House, Venus/Jupiter & Dasha',
    },
    predictions: {
      title: 'Horoscope Predictions Engine',
      subtitle: 'Synthesizes D1, Vargas, Dasha/Bhukti, Gochara transits, Aspects & selected tradition',
      refreshBtn: 'Refresh Predictions',
      selectFirst: 'Please generate or select a customer Jathagam first to view 12-category Horoscope Predictions.',
      confidence: 'Confidence',
      period: 'Applicable Period',
      supportingFactors: 'Supporting Astrological Factors',
      conflicting: 'Conflicting / Qualifying Indications',
    },
    customers: {
      title: 'Customer Records',
      subtitle: 'Persistent customer database with duplicate prevention',
      addTitle: 'Add New Customer',
      editTitle: 'Edit Customer',
      saveBtn: 'Save Customer',
      updateBtn: 'Update Customer',
      searchBtn: 'Search',
      confirmDelete: 'Delete this customer and all associated horoscopes?',
    },
    reports: {
      title: 'Reports & PDF Library',
      subtitle: 'Server-generated A4 PDF archive',
      openReprint: 'Open / Reprint',
      empty: 'No PDF reports generated yet. Export a PDF from Panchangam, Jathagam, or Marriage Matching.',
    },
    settings: {
      title: 'Settings & Owner Control Center',
      signedInAs: 'Signed in as',
      createUserTitle: 'Create Operator / Administrator',
      createUserBtn: 'Create Account',
      backupTitle: 'Database Backup & Restore',
      backupBtn: 'Download Full Backup',
      usersTitle: 'Users & Roles',
      auditTitle: 'Recent Audit Activity',
    },
    voice: {
      title: 'VAKYA Voice Control Assistant',
      tapToSpeak: 'Tap to Speak',
      listening: 'Listening...',
      confirmRequired: 'Confirmation Required',
      confirmProceed: 'Confirm & Proceed',
      placeholder: 'Type command e.g. "Open Jathagam"',
      run: 'Run',
      defaultFeedback: 'Speak a command or type below (e.g., "Open Jathagam", "Show today Panchangam", "Generate horoscope PDF").',
    },
    ai: {
      title: 'AI Astrology Assistant',
      greeting: 'Welcome! Ask me anything about the horoscope or daily Panchangam. I separate calculated facts from traditional interpretations.',
      placeholder: 'Ask your astrology question in English...',
      ask: 'Ask',
      analyzing: 'Analyzing planetary factors...',
      listen: 'Listen',
    },
  },

  ta: {
    appTitle: 'வாக்கிய ஆஸ்ட்ரோ',
    tagline: 'பண்டைய ஞானம். நுண்ணறிவு ஜோதிடம்.',
    edition: 'தொழில்முறை பதிப்பு',
    nav: {
      dashboard: 'முகப்பு',
      panchangam: 'தினசரி பஞ்சாங்கம்',
      jathagam: 'ஜாதகம்',
      marriage: 'திருமணப் பொருத்தம்',
      predictions: 'ஜாதகப் பலன்கள்',
      dasha: 'தசா புக்தி',
      transit: 'கோசாரம்',
      muhurtham: 'முகூர்த்தம்',
      prasannam: 'பிரசன்னம்',
      ashtakavarga: 'அஷ்டவர்க்கம்',
      'yoga-dosha': 'யோகம் மற்றும் தோஷம்',
      numerology: 'எண் கணிதம்',
      vastu: 'வாஸ்து',
      chat: 'ஜோதிட உரையாடல் உதவியாளர்',
      reports: 'அறிக்கைகள் மற்றும் ஆவணக் காப்பகம்',
      customers: 'வாடிக்கையாளர் பதிவுகள்',
      settings: 'அமைப்புகள்',
    },
    common: {
      searchPlaceholder: 'வாடிக்கையாளர், ஜாதகம், அறிக்கை தேடுக...',
      newJathagam: 'புதிய ஜாதகம்',
      voice: 'குரல்',
      signOut: 'வெளியேறு',
      signIn: 'உள்நுழை',
      email: 'மின்னஞ்சல் முகவரி',
      password: 'கடவுச்சொல்',
      calculate: 'கணக்கிடு',
      calculating: 'கணக்கிடப்படுகிறது...',
      save: 'சேமி',
      update: 'புதுப்பி',
      delete: 'நீக்கு',
      cancel: 'ரத்து செய்',
      confirm: 'உறுதிப்படுத்து',
      print: 'அச்சிடு',
      exportPdf: 'ஆவணம் பதிவிறக்கு',
      loading: 'ஏற்றப்படுகிறது...',
      noData: 'பதிவுகள் இல்லை.',
      alertsTitle: 'ஜோதிட அறிவிப்புகள்',
      date: 'தேதி',
      location: 'இடம்',
      method: 'கணித முறை',
      ayanamsa: 'அயனாம்சம்',
      vakyaLabel: 'வாக்கிய பஞ்சாங்கம் (முதன்மை)',
      drikLabel: 'திருக்கணிதம் (வானியல்)',
    },
    login: {
      subtitle: 'தொழில்முறை பதிப்பு • பண்டைய ஞானம். நுண்ணறிவு ஜோதிடம்.',
      quickRole: 'விரைவு உள்நுழைவு (மாதிரி கடவுச்சொல்: Vakya@2026)',
      authenticating: 'சரிபார்க்கப்படுகிறது...',
      button: 'வாக்கிய ஆஸ்ட்ரோவில் உள்நுழைக',
    },
    dashboard: {
      heroTitle: 'வாக்கிய ஆஸ்ட்ரோ – தொழில்முறை பதிப்பு',
      sunrise: 'சூரிய உதயம்',
      sunset: 'சூரிய அஸ்தமனம்',
      moonrise: 'சந்திர உதயம்',
      moonset: 'சந்திர அஸ்தமனம்',
      tamilMonth: 'தமிழ் மாதம்',
      tamilYear: 'தமிழ் ஆண்டு',
      paksham: 'பக்ஷம்',
      moonSign: 'சந்திர ராசி',
      sunSign: 'சூரிய ராசி',
      dailyEssentials: 'தினசரி பஞ்சாங்க விவரங்கள்',
      openFullPanchangam: 'முழு வாக்கிய பஞ்சாங்கம் காண்க',
      timelineTitle: 'இருபத்து நான்கு மணி நேர முகூர்த்த மற்றும் கால அட்டவணை',
      planetaryTitle: 'இன்றைய கிரக நிலைகள்',
      summaryTitle: 'இன்றைய சுருக்கம் மற்றும் விசேஷங்கள்',
      transitAlertTitle: 'கோசார மற்றும் சந்திராஷ்டம எச்சரிக்கை',
      recentCustomers: 'சமீபத்திய வாடிக்கையாளர் பதிவுகள்',
      recentHoroscopes: 'சமீபத்திய ஜாதகங்கள்',
      viewAll: 'அனைத்தும் காண்க',
      cards: [
        '1. திதி', '2. வாரம்', '3. நட்சத்திரம்', '4. யோகம்',
        '5. கரணம்', '6. சந்திராஷ்டமம்', '7. ராகு காலம்', '8. எமகண்டம்',
        '9. குளிகை', '10. அபிஜித் முகூர்த்தம்', '11. துர்முகூர்த்தம்', '12. அமிர்த காலம்',
      ],
    },
    panchangam: {
      title: 'வாக்கிய பஞ்சாங்கம்',
      subtitle: 'முதன்மை: வாக்கிய மரபு (சூரிய சித்தாந்தம்) • தனி திருக்கணித அமைப்பு',
      dailyTab: 'தினசரி பஞ்சாங்கம்',
      monthlyTab: 'மாதாந்திர பஞ்சாங்கம்',
      annualTab: 'வருடாந்திர விரத மற்றும் பண்டிகை நாட்கள்',
      tamilCalendar: 'தமிழ் நாட்காட்டி',
      panchaAngas: 'பஞ்சாங்க ஐந்து உறுப்புகள்',
      auspiciousWindows: 'சுப மற்றும் அசுப நேரங்கள்',
      discrepancyTitle: 'வாக்கியம் மற்றும் திருக்கணிதம் வேறுபாட்டு அறிக்கை',
      reloadMonth: 'மாதத்தை மீண்டும் ஏற்று',
      reloadYear: 'ஆண்டை மீண்டும் ஏற்று',
    },
    jathagam: {
      title: 'ஜாதக கணிதம்',
      subtitle: 'ராசி, நவாம்சம், வர்க்க சக்கரங்கள், தசா புக்தி அந்தரம், அஷ்டவர்க்கம் மற்றும் ஷட்பலம்',
      nativeName: 'பெயர்',
      gender: 'பாலினம்',
      dob: 'பிறந்த தேதி',
      birthTime: 'துல்லிய பிறந்த நேரம்',
      birthPlace: 'பிறந்த இடம்',
      generateBtn: 'ஜாதகம் கணித்து சேமி',
      rasiChart: 'ராசி சக்கரம்',
      divisionalChart: 'வர்க்க சக்கரம்',
      planetaryTable: 'கிரக நிலைகள், ஆட்சி உச்சம் மற்றும் பலம்',
      dashaTitle: 'விம்சோத்தரி தசா புக்தி அந்தரம்',
    },
    marriage: {
      title: 'திருமணப் பொருத்தம் (பத்து பொருத்தம்)',
      subtitle: 'ரஜ்ஜு, வேதை, செவ்வாய் தோஷம், ஏழாம் பாவம், சுக்கிரன் குரு மற்றும் தசா பொருத்தம்',
      brideDetails: 'மணமகள் விவரம்',
      groomDetails: 'மணமகன் விவரம்',
      evaluateBtn: 'பத்து பொருத்தம் மற்றும் ஜாதகப் பொருத்தம் பார்க்க',
      evaluating: 'பொருத்தம் கணக்கிடப்படுகிறது...',
      verdictLabel: 'பாரம்பரிய பொருத்த முடிவு',
      tenPoruthamTitle: 'தச பொருத்த ஆய்வு',
      kujaDosham: 'செவ்வாய் தோஷம்',
      seventhHouse: 'ஏழாம் பாவம், சுக்கிரன் குரு மற்றும் தசா நிலை',
    },
    predictions: {
      title: 'ஜாதகப் பலன்கள் அமைப்பு',
      subtitle: 'ராசி, வர்க்கம், தசா புக்தி, கோசாரம் மற்றும் கிரக பார்வைகளின் அடிப்படையில்',
      refreshBtn: 'பலன்களைப் புதுப்பி',
      selectFirst: 'பன்னிரண்டு பிரிவு ஜாதகப் பலன்களைக் காண முதலில் ஒரு ஜாதகத்தைக் கணிக்கவும் அல்லது தேர்ந்தெடுக்கவும்.',
      confidence: 'நம்பகத்தன்மை',
      period: 'பொருந்தும் காலம்',
      supportingFactors: 'ஆதார ஜோதிட காரணிகள்',
      conflicting: 'கவனிக்க வேண்டிய எதிர்மறை அமைப்புகள்',
    },
    customers: {
      title: 'வாடிக்கையாளர் பதிவுகள்',
      subtitle: 'இரட்டிப்புப் பதிவு தடுப்புடன் கூடிய நிரந்தர வாடிக்கையாளர் தரவுத்தளம்',
      addTitle: 'புதிய வாடிக்கையாளர் சேர்க்க',
      editTitle: 'வாடிக்கையாளர் விவரம் திருத்து',
      saveBtn: 'வாடிக்கையாளரைச் சேமி',
      updateBtn: 'விவரங்களைப் புதுப்பி',
      searchBtn: 'தேடு',
      confirmDelete: 'இந்த வாடிக்கையாளரையும் தொடர்புடைய ஜாதகங்களையும் நீக்கவா?',
    },
    reports: {
      title: 'அறிக்கைகள் மற்றும் ஆவணக் காப்பகம்',
      subtitle: 'சேவையகத்தில் உருவாக்கப்பட்ட ஆவணக் காப்பகம்',
      openReprint: 'திற / மீண்டும் அச்சிடு',
      empty: 'இதுவரை ஆவணங்கள் உருவாக்கப்படவில்லை. பஞ்சாங்கம், ஜாதகம் அல்லது திருமணப் பொருத்தத்தில் இருந்து உருவாக்கவும்.',
    },
    settings: {
      title: 'அமைப்புகள் மற்றும் உரிமையாளர் கட்டுப்பாட்டு மையம்',
      signedInAs: 'உள்நுழைந்த பயனர்',
      createUserTitle: 'புதிய இயக்குநர் அல்லது நிர்வாகியை உருவாக்கு',
      createUserBtn: 'கணக்கை உருவாக்கு',
      backupTitle: 'தரவுத்தள காப்பு மற்றும் மீட்டெடுப்பு',
      backupBtn: 'முழு காப்புப் பிரதி பதிவிறக்கு',
      usersTitle: 'பயனர்கள் மற்றும் பொறுப்புகள்',
      auditTitle: 'சமீபத்திய செயல்பாட்டுப் பதிவுகள்',
    },
    voice: {
      title: 'வாக்கிய குரல் கட்டுப்பாட்டு உதவியாளர்',
      tapToSpeak: 'பேச அழுத்தவும்',
      listening: 'கேட்கிறது...',
      confirmRequired: 'உறுதிப்படுத்தல் தேவை',
      confirmProceed: 'உறுதிப்படுத்தி தொடரவும்',
      placeholder: 'கட்டளையைத் தட்டச்சு செய்க (எ.கா. "ஜாதகம் திற")',
      run: 'இயக்கு',
      defaultFeedback: 'குரல் கட்டளை கூறுங்கள் அல்லது கீழே தட்டச்சு செய்யுங்கள் (எ.கா. "ஜாதகம் திற", "இன்றைய பஞ்சாங்கம் காட்டு").',
    },
    ai: {
      title: 'செயற்கை நுண்ணறிவு ஜோதிட உதவியாளர்',
      greeting: 'வணக்கம்! ஜாதகம் அல்லது இன்றைய பஞ்சாங்கம் குறித்து தமிழில் கேளுங்கள். கணிக்கப்பட்ட உண்மைகளையும் பாரம்பரிய விளக்கங்களையும் தனித்தனியாகத் தருவேன்.',
      placeholder: 'உங்கள் ஜோதிடக் கேள்வியைத் தமிழில் கேளுங்கள்...',
      ask: 'கேள்',
      analyzing: 'கிரக நிலைகள் ஆராயப்படுகின்றன...',
      listen: 'கேட்கவும்',
    },
  },

  tanglish: {
    appTitle: 'VAKYA ASTRO',
    tagline: 'Pazhaya Gnanam. Ariviyal Jothidam.',
    edition: 'Thozhilmurai Pathippu',
    nav: {
      dashboard: 'Mugappu',
      panchangam: 'Dhinachari Panchangam',
      jathagam: 'Jathagam',
      marriage: 'Thirumana Porutham',
      predictions: 'Jathaga Palangal',
      dasha: 'Dasha & Bhukti',
      transit: 'Gochara Peyarchi',
      muhurtham: 'Suba Muhurtham',
      prasannam: 'Prasannam',
      ashtakavarga: 'Ashtakavargam',
      'yoga-dosha': 'Yogam & Dosham',
      numerology: 'En Kanitham',
      vastu: 'Vastu Sasthiram',
      chat: 'Jothida Uraiyadal Udhaviyalar',
      reports: 'Arikkai & PDF Library',
      customers: 'Vaadikkaiyalar Pathivu',
      settings: 'Amaippugal',
    },
    common: {
      searchPlaceholder: 'Vaadikkaiyalar, Jathagam, Arikkai thedu...',
      newJathagam: 'Pudhiya Jathagam',
      voice: 'Kural',
      signOut: 'Veliyeru',
      signIn: 'Ulla Sellavum',
      email: 'Minnanjal Mugavari',
      password: 'Kadavuchol',
      calculate: 'Kanakku Podu',
      calculating: 'Kanakku podugirathu...',
      save: 'Semi',
      update: 'Puduppi',
      delete: 'Neekku',
      cancel: 'Rathu Sei',
      confirm: 'Urudhi Sei',
      print: 'Print Edu',
      exportPdf: 'PDF Download Sei',
      loading: 'Load aagirathu...',
      noData: 'Pathivugal illai.',
      alertsTitle: 'Jothida Arivippugal',
      date: 'Thedhi',
      location: 'Idam',
      method: 'Kanitha Murai',
      ayanamsa: 'Ayanamsam',
      vakyaLabel: 'Vakya Panchangam (Mudhanmai)',
      drikLabel: 'Drik Ganitham (Vaaniyal)',
    },
    login: {
      subtitle: 'THOZHILMURAI PATHIPPU • PAZHAYA GNANAM. ARIVIYAL JOTHIDAM.',
      quickRole: 'Viraivu Ulnuzhaivu (Kadavuchol: Vakya@2026)',
      authenticating: 'Sari paarkkirathu...',
      button: 'VAKYA ASTRO Ulla Sellavum',
    },
    dashboard: {
      heroTitle: 'VAKYA ASTRO – Thozhilmurai Pathippu',
      sunrise: 'Sooriya Udhayam',
      sunset: 'Sooriya Asthamanam',
      moonrise: 'Chandira Udhayam',
      moonset: 'Chandira Asthamanam',
      tamilMonth: 'Tamil Maadham',
      tamilYear: 'Tamil Aandu',
      paksham: 'Paksham',
      moonSign: 'Chandira Rasi',
      sunSign: 'Sooriya Rasi',
      dailyEssentials: 'Dhinachari Panchangam Vivarangal',
      openFullPanchangam: 'Muzhu Vakya Panchangam Paarkka',
      timelineTitle: '24 Mani Nera Muhurtham & Kaala Attavanai',
      planetaryTitle: 'Indraya Graha Nilaigal',
      summaryTitle: 'Indraya Surukkam & Viseshangal',
      transitAlertTitle: 'Gochara & Chandrashtamam Echcharikkai',
      recentCustomers: 'Samibathiya Vaadikkaiyalar Pathivugal',
      recentHoroscopes: 'Samibathiya Jathagangal',
      viewAll: 'Anaithum Paarkka',
      cards: [
        '1. Thithi', '2. Vaaram', '3. Nakshatram', '4. Yogam',
        '5. Karanam', '6. Chandrashtamam', '7. Rahu Kaalam', '8. Yamagandam',
        '9. Kuligai', '10. Abhijit Muhurtham', '11. Durmuhurtham', '12. Amirtha Kaalam',
      ],
    },
    panchangam: {
      title: 'Vakya Panchangam',
      subtitle: 'Mudhanmai: Vakya Marabu (Sooriya Siddhantham) • Thani Drik Ganitham',
      dailyTab: 'Dhinachari Panchangam',
      monthlyTab: 'Maadha Panchangam',
      annualTab: 'Varuda Viradham & Pandigai Naatkal',
      tamilCalendar: 'Tamil Naatkaatti',
      panchaAngas: 'Aindhu Panchanga Uruppugal',
      auspiciousWindows: 'Suba & Asuba Nerangal',
      discrepancyTitle: 'Vakya & Drik Verubaadu Arikkai',
      reloadMonth: 'Maadham Meendum Edu',
      reloadYear: 'Varudam Meendum Edu',
    },
    jathagam: {
      title: 'Jathaga Kanitham',
      subtitle: 'Rasi, Navamsam, Varga Kattangal, Dasha Bhukti Antara, Ashtakavargam & Shadbalam',
      nativeName: 'Peyar',
      gender: 'Paalinam',
      dob: 'Pirandha Thedhi',
      birthTime: 'Sariyaana Pirandha Neram',
      birthPlace: 'Pirandha Idam',
      generateBtn: 'Jathagam Kanithu Semi',
      rasiChart: 'RASI KATTAM (D1)',
      divisionalChart: 'Varga Kattam (D1–D60)',
      planetaryTable: 'Graha Nilaigal, Aatchi Uchcham & Balam',
      dashaTitle: 'Vimshottari Dasha, Bhukti & Antara',
    },
    marriage: {
      title: 'Thirumana Porutham (10 Porutham)',
      subtitle: 'Rajju, Vedhai, Sevvai Dosham, 7-aam Bhavam, Sukkiran Guru & Dasha Porutham',
      brideDetails: 'Manamagal Vivaram',
      groomDetails: 'Manamagan Vivaram',
      evaluateBtn: '10 Porutham & Jathaga Porutham Paarkka',
      evaluating: 'Porutham kanikkirathu...',
      verdictLabel: 'Paarambariya Porutha Mudivu',
      tenPoruthamTitle: '10 Porutha Aayvu',
      kujaDosham: 'Sevvai Dosham',
      seventhHouse: '7-aam Bhavam, Sukkiran Guru & Dasha Nilai',
    },
    predictions: {
      title: 'Jathaga Palangal Amaippu',
      subtitle: 'Rasi, Vargam, Dasha Bhukti, Gochara & Graha Paarvaigal adippadaiyil',
      refreshBtn: 'Palangal Puduppi',
      selectFirst: '12 vagai Jathaga Palangal paarkka mudhalil oru Jathagam kanikkavum alladhu therndhedukkavum.',
      confidence: 'Nambagaththanmai',
      period: 'Porundhum Kaalam',
      supportingFactors: 'Aadhara Jothida Kaaranigal',
      conflicting: 'Kavanikka Vendiya Ethirmarai Amaippugal',
    },
    customers: {
      title: 'Vaadikkaiyalar Pathivugal',
      subtitle: 'Irattippu pathivu thaduppu udan niranthara vaadikkaiyalar thoguppu',
      addTitle: 'Pudhiya Vaadikkaiyalar Serkka',
      editTitle: 'Vaadikkaiyalar Vivaram Thiruththu',
      saveBtn: 'Vaadikkaiyalar Semi',
      updateBtn: 'Vivaram Puduppi',
      searchBtn: 'Thedu',
      confirmDelete: 'Indha vaadikkaiyalar matrum jathagangalai neekkava?',
    },
    reports: {
      title: 'Arikkai & PDF Library',
      subtitle: 'Server-il uruvaakkappatta A4 PDF thoguppu',
      openReprint: 'Thira / Print Edu',
      empty: 'Idhuvarai PDF uruvaakkappadavillai. Panchangam, Jathagam alladhu Thirumana Poruthathil irundhu uruvaakkavum.',
    },
    settings: {
      title: 'Amaippugal & Urimaiyalar Kattuppaadu',
      signedInAs: 'Ulnuzhaintha Payanar',
      createUserTitle: 'Pudhiya Operator / Admin Uruvaakku',
      createUserBtn: 'Kanakku Uruvaakku',
      backupTitle: 'Database Backup & Restore',
      backupBtn: 'Muzhu Backup Download Sei',
      usersTitle: 'Payanargal & Poruppugal',
      auditTitle: 'Samibathiya Seyalpaadu Pathivugal',
    },
    voice: {
      title: 'VAKYA Kural Kattuppaadu Udhaviyalar',
      tapToSpeak: 'Pesa Azhuththavum',
      listening: 'Ketkirathu...',
      confirmRequired: 'Urudhippaduthal Thevai',
      confirmProceed: 'Urudhi Seidhu Thodaravum',
      placeholder: 'Kattalai type seiyavum (e.g. "Jathagam open pannu")',
      run: 'Iyakku',
      defaultFeedback: 'Kural kattalai sollungal alladhu keezhe type seiyungal (e.g. "Indraya Panchangam kaatu", "Jathagam open pannu").',
    },
    ai: {
      title: 'AI Jothida Udhaviyalar',
      greeting: 'Vanakkam! Ungal jathagam alladhu indraya panchangam patri Tanglish-il kelungal. Kanikkappatta unmaigalaiyum paarambariya vilakkangalaiyum thanithaniyaaga tharuven.',
      placeholder: 'Ungal jothida kelviyai Tanglish-il kelungal...',
      ask: 'Kel',
      analyzing: 'Graha nilaigal aaraayappadugindrana...',
      listen: 'Kelungal',
    },
  },
};

export function getT(lang: AppLanguage): TranslationSet {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}
