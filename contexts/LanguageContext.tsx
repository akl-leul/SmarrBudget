import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'am' | 'om' | 'ti' | 'so' | 'fr' | 'es';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const LANGUAGE_KEY = '@smartBudget_language';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem(LANGUAGE_KEY);
      if (savedLanguage) {
        setLanguageState(savedLanguage as Language);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const setLanguage = async (lang: Language) => {
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, lang);
      setLanguageState(lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    return translations[language]?.[key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
}

// Translations
const translations: Record<Language, Record<string, string>> = {
  en: {
    // Welcome Screen
    'welcome.title1': 'Track Your Finances',
    'welcome.subtitle1': 'Take control of your money with smart budgeting and expense tracking',
    'welcome.title2': 'Set Budget Goals',
    'welcome.subtitle2': 'Create budgets, monitor spending, and achieve your financial goals',
    'welcome.title3': 'Stay Informed',
    'welcome.subtitle3': 'Get insights, news, and tips to make better financial decisions',
    'welcome.next': 'Next',
    'welcome.skip': 'Skip',
    'welcome.getStarted': 'Get Started',
    
    // Auth
    'auth.login': 'Login',
    'auth.signup': 'Sign Up',
    'auth.signupSubtitle': 'Sign up to start managing your finances',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.confirmPassword': 'Confirm Password',
    'auth.forgotPassword': 'Forgot Password?',
    'auth.rememberMe': 'Remember Me',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    'auth.signOut': 'Sign Out',
    'auth.acceptTerms': 'I accept the',
    'auth.termsOfService': 'Terms of Service',
    'auth.privacyPolicy': 'Privacy Policy',
    'auth.emailRequired': 'Email is required',
    'auth.invalidEmail': 'Invalid email address',
    'auth.fixErrors': 'Please fix the errors below',
    'auth.resetFailed': 'Failed to send reset email',
    'auth.checkEmail': 'Check Your Email',
    'auth.resetEmailSent': 'We\'ve sent a password reset link to your email',
    'auth.backToLogin': 'Back to Login',
    'auth.resendEmail': 'Resend Email',
    'auth.resetInstructions': 'Enter your email address and we\'ll send you a link to reset your password',
    'auth.enterEmail': 'Enter your email',
    'auth.sendResetLink': 'Send Reset Link',
    'auth.rememberPassword': 'Remember your password?',
    
    // Home
    'home.welcome': 'Welcome back 👋',
    'home.totalBalance': 'Total Balance',
    'home.totalDeficit': 'Total Deficit',
    'home.income': 'Income',
    'home.expense': 'Expense',
    'home.recentTransactions': 'Recent Transactions',
    'home.viewAll': 'View All',
    'home.financialNews': 'Financial News',
    
    // Transactions
    'transaction.add': 'Add Transaction',
    'transaction.edit': 'Edit Transaction',
    'transaction.amount': 'Amount',
    'transaction.category': 'Category',
    'transaction.description': 'Description',
    'transaction.date': 'Date',
    'transaction.type': 'Type',
    'transaction.save': 'Save',
    'transaction.delete': 'Delete',
    
    // Budget
    'budget.title': 'Budgets',
    'budget.create': 'Create Budget',
    'budget.limit': 'Limit',
    'budget.spent': 'Spent',
    'budget.remaining': 'Remaining',
    'budget.progress': 'Progress',
    
    // Settings
    'settings.title': 'Settings',
    'settings.account': 'ACCOUNT',
    'settings.profile': 'Edit Profile',
    'settings.accountSettings': 'Account Settings',
    'settings.changePassword': 'Change Password',
    'settings.emailPreferences': 'Email Preferences',
    'settings.notificationSettings': 'Notification Settings',
    'settings.appearance': 'APPEARANCE',
    'settings.theme': 'Theme',
    'settings.language': 'Language',
    'settings.information': 'INFORMATION',
    'settings.about': 'About',
    'settings.privacy': 'Privacy Policy',
    'settings.terms': 'Terms of Service',
    'settings.help': 'Help & Support',
    'settings.deleteAccount': 'Delete Account',
    
    // Profile
    'profile.title': 'Profile',
    'profile.username': 'Username',
    'profile.email': 'Email',
    'profile.update': 'Update Profile',
    'profile.uploadPhoto': 'Upload Photo',
    'profile.removePhoto': 'Remove Photo',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.add': 'Add',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.sort': 'Sort',
    'common.loading': 'Loading...',
    'common.success': 'Success',
    'common.error': 'Error',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.next': 'Next',
    'common.done': 'Done',
    'common.close': 'Close',
    'common.user': 'User',
    'common.yes': 'Yes',
    'common.no': 'No',
    
    // Profile
    'profile.editProfile': 'Edit Profile',
    'profile.fullName': 'Full Name',
    'profile.bio': 'Bio',
    'profile.phone': 'Phone',
    'profile.updateProfile': 'Update Profile',
    'profile.changeAvatar': 'Change Avatar',
    
    // Transactions
    'transactions.title': 'Transactions',
    'transactions.all': 'All Transactions',
    'transactions.income': 'Income',
    'transactions.expense': 'Expense',
    'transactions.date': 'Date',
    'transactions.noTransactions': 'No transactions yet',
    'transactions.addFirst': 'Add your first transaction',
    
    // Budget
    'budget.edit': 'Edit Budget',
    'budget.name': 'Budget Name',
    'budget.noBudgets': 'No budgets yet',
    'budget.createFirst': 'Create your first budget',
    
    // Analytics
    'analytics.title': 'Analytics',
    'analytics.overview': 'Overview',
    'analytics.thisMonth': 'This Month',
    'analytics.lastMonth': 'Last Month',
    'analytics.thisYear': 'This Year',
    'analytics.spending': 'Spending',
    'analytics.byCategory': 'By Category',
    
    // Account
    'account.title': 'Account',
    'account.personalInfo': 'Personal Information',
    'account.security': 'Security',
    'account.changePassword': 'Change Password',
    'account.emailPreferences': 'Email Preferences',
    'account.notifications': 'Notifications',
    'account.deleteAccount': 'Delete Account',
    
    // Help & Support
    'help.title': 'Help & Support',
    'help.faq': 'FAQ',
    'help.contactUs': 'Contact Us',
    'help.reportBug': 'Report a Bug',
    'help.feedback': 'Send Feedback',
    
    // About
    'about.title': 'About',
    'about.version': 'Version',
    'about.termsOfService': 'Terms of Service',
    'about.privacyPolicy': 'Privacy Policy',
    
    // Onboarding
    'onboarding.welcome': 'Welcome to SmartBudget',
    'onboarding.setupProfile': 'Set Up Your Profile',
    'onboarding.addFirstTransaction': 'Add Your First Transaction',
    'onboarding.complete': 'You\'re All Set!',
  },
  
  am: {
    // Amharic translations
    'welcome.title1': 'ገንዘብዎን ይከታተሉ',
    'welcome.subtitle1': 'በብልህ በጀት እና ወጪ ክትትል ገንዘብዎን ይቆጣጠሩ',
    'welcome.title2': 'የበጀት ግቦችን ያስቀምጡ',
    'welcome.subtitle2': 'በጀቶችን ይፍጠሩ፣ ወጪዎችን ይከታተሉ እና የገንዘብ ግቦችዎን ያሳኩ',
    'welcome.title3': 'መረጃ ያግኙ',
    'welcome.subtitle3': 'የተሻሉ የገንዘብ ውሳኔዎችን ለማድረግ ግንዛቤዎችን፣ ዜናዎችን እና ምክሮችን ያግኙ',
    'welcome.next': 'ቀጣይ',
    'welcome.skip': 'ዝለል',
    'welcome.getStarted': 'ጀምር',
    
    'auth.login': 'ግባ',
    'auth.signup': 'ይመዝገቡ',
    'auth.signupSubtitle': 'ገንዘብዎን ለማስተዳደር ይመዝገቡ',
    'auth.email': 'ኢሜይል',
    'auth.password': 'የይለፍ ቃል',
    'auth.confirmPassword': 'የይለፍ ቃል ያረጋግጡ',
    'auth.haveAccount': 'መለያ አለዎት?',
    'auth.noAccount': 'መለያ የለዎትም?',
    'auth.signOut': 'ውጣ',
    'auth.acceptTerms': 'እቀበላለሁ',
    'auth.termsOfService': 'የአገልግሎት ውል',
    'auth.privacyPolicy': 'የግላዊነት ፖሊሲ',
    
    'home.welcome': 'እንኳን ደህና መጡ',
    'home.totalBalance': 'ጠቅላላ ሂሳብ',
    'home.totalDeficit': 'ጠቅላላ ጉድለት',
    'home.income': 'ገቢ',
    'home.expense': 'ወጪ',
    'home.recentTransactions': 'የቅርብ ጊዜ ግብይቶች',
    'home.viewAll': 'ሁሉንም ይመልከቱ',
    'home.financialNews': 'የገንዘብ ዜና',
    
    'transaction.add': 'ግብይት ጨምር',
    'transaction.amount': 'መጠን',
    'transaction.category': 'ምድብ',
    'transaction.description': 'መግለጫ',
    'transaction.save': 'አስቀምጥ',
    
    'settings.title': 'ቅንብሮች',
    'settings.appearance': 'ገጽታ',
    'settings.language': 'ቋንቋ',
    'settings.theme': 'ገጽታ',
    'settings.account': 'መለያ',
    'settings.information': 'መረጃ',
    
    'common.save': 'አስቀምጥ',
    'common.cancel': 'ሰርዝ',
    'common.delete': 'ሰርዝ',
    'common.loading': 'በመጫን ላይ...',
    'common.user': 'ተጠቃሚ',
  },
  
  om: {
    // Afaan Oromo translations
    'welcome.title1': 'Maallaq Kee Hordofi',
    'welcome.subtitle1': 'Baajata ogeessaa fi hordoffii baasii waliin maallaq kee to\'adhu',
    'welcome.title2': 'Galma Baajata Kaa\'i',
    'welcome.subtitle2': 'Baajata uumi, baasii hordofi, fi galma maallaq kee galmaan ga\'i',
    'welcome.title3': 'Odeeffannoo Argadhu',
    'welcome.subtitle3': 'Murtoo maallaq fooyya\'aa ta\'e kennuuf hubannoo, oduu fi gorsa argadhu',
    'welcome.next': 'Itti Aansu',
    'welcome.skip': 'Utaali',
    'welcome.getStarted': 'Jalqabi',
    
    'auth.login': 'Seeni',
    'auth.signup': 'Galmaa\'i',
    'auth.signupSubtitle': 'Maallaq kee bulchuuf galmaa\'i',
    'auth.email': 'Imeelii',
    'auth.password': 'Jecha Icciitii',
    'auth.confirmPassword': 'Jecha Icciitii Mirkaneessi',
    'auth.forgotPassword': 'Jecha Icciitii Irraanfatte?',
    'auth.rememberMe': 'Na Yaadadhu',
    'auth.noAccount': 'Herrega hin qabdu?',
    'auth.haveAccount': 'Herrega qabdaa?',
    'auth.signOut': 'Ba\'i',
    'auth.acceptTerms': 'Nan fudhadha',
    'auth.termsOfService': 'Haala Tajaajilaa',
    'auth.privacyPolicy': 'Imaammata Dhuunfaa',
    
    'home.welcome': 'Baga nagaan dhufte',
    'home.totalBalance': 'Madaallii Waliigalaa',
    'home.totalDeficit': 'Hanqina Waliigalaa',
    'home.income': 'Galii',
    'home.expense': 'Baasii',
    'home.recentTransactions': 'Jijjiirraa Dhiyoo',
    'home.viewAll': 'Hunda Ilaali',
    'home.financialNews': 'Oduu Maallaqaa',
    
    'transaction.add': 'Jijjiirraa Ida\'i',
    'transaction.amount': 'Hanga',
    'transaction.category': 'Ramaddii',
    'transaction.description': 'Ibsa',
    'transaction.save': 'Olkaa\'i',
    
    'settings.title': 'Qindaa\'ina',
    'settings.appearance': 'BIFAA',
    'settings.language': 'Afaan',
    'settings.theme': 'Bifaa',
    'settings.account': 'HERREGA',
    'settings.information': 'ODEEFFANNOO',
    
    'common.save': 'Olkaa\'i',
    'common.cancel': 'Dhiisi',
    'common.delete': 'Haqi',
    'common.loading': 'Fe\'aa jira...',
    'common.user': 'Fayyadamaa',
  },
  
  ti: {
    // Tigrinya translations
    'welcome.title1': 'ገንዘብካ ተኸታተል',
    'welcome.subtitle1': 'ብብልሒ በጀትን ምክትታል ወጻኢታትን ገንዘብካ ተቆጻጸር',
    'welcome.title2': 'ዕላማታት በጀት ኣቐምጥ',
    'welcome.subtitle2': 'በጀታት ፍጠር፣ ወጻኢታት ተኸታተል፣ ዕላማታት ገንዘብካ ምዝገብ',
    'welcome.title3': 'ሓበሬታ ረክብ',
    'welcome.subtitle3': 'ዝሓሸ ውሳኔታት ገንዘብ ንምግባር ርድኢት፣ ዜና፣ ምኽርታት ረክብ',
    'welcome.next': 'ቀጻሊ',
    'welcome.skip': 'ዝለል',
    'welcome.getStarted': 'ጀምር',
    
    'auth.login': 'እተው',
    'auth.signup': 'ምዝገባ',
    'auth.signupSubtitle': 'ገንዘብካ ንምምሕዳር ተመዝገብ',
    'auth.email': 'ኢመይል',
    'auth.password': 'መሕለፊ ቃል',
    'auth.confirmPassword': 'መሕለፊ ቃል ኣረጋግጽ',
    'auth.forgotPassword': 'መሕለፊ ቃል ረሲዕካዮ?',
    'auth.rememberMe': 'ዘክረኒ',
    'auth.noAccount': 'ሂሳብ የብልካን?',
    'auth.haveAccount': 'ሂሳብ ኣለካ?',
    'auth.signOut': 'ውጻእ',
    'auth.acceptTerms': 'እቕበል',
    'auth.termsOfService': 'ውዕል ኣገልግሎት',
    'auth.privacyPolicy': 'ፖሊሲ ምስጢራዊነት',
    
    'home.welcome': 'ደሓን መጻእካ',
    'home.totalBalance': 'ጠቕላላ ሂሳብ',
    'home.totalDeficit': 'ጠቕላላ ጉድለት',
    'home.income': 'እቶት',
    'home.expense': 'ወጻኢ',
    'home.recentTransactions': 'ናይ ቀረባ ግብይቲ',
    'home.viewAll': 'ኩሉ ርአይ',
    'home.financialNews': 'ዜና ገንዘብ',
    
    'transaction.add': 'ግብይቲ ወስኽ',
    'transaction.amount': 'መጠን',
    'transaction.category': 'ምድብ',
    'transaction.description': 'መግለጺ',
    'transaction.save': 'ዓቅብ',
    
    'settings.title': 'ኣቀማምጣ',
    'settings.appearance': 'ምርኢት',
    'settings.language': 'ቋንቋ',
    'settings.theme': 'ቴማ',
    'settings.account': 'ሂሳብ',
    'settings.information': 'ሓበሬታ',
    
    'common.save': 'ዓቅብ',
    'common.cancel': 'ሰርዝ',
    'common.delete': 'ደምስስ',
    'common.loading': 'ይጽዕን ኣሎ...',
    'common.user': 'ተጠቃሚ',
  },
  
  so: {
    // Somali translations
    'welcome.title1': 'La Socod Maaliyadaada',
    'welcome.subtitle1': 'Xakamee lacagtaada miisaaniyad caqli-gal ah iyo la socodka kharashka',
    'welcome.title2': 'Dhig Yoolalka Miisaaniyadda',
    'welcome.subtitle2': 'Samee miisaaniyadaha, la socod kharashka, oo gaadh yoolalkaaga maaliyadeed',
    'welcome.title3': 'Hel Macluumaad',
    'welcome.subtitle3': 'Hel aragtiyo, wararka, iyo talooyin si aad u sameyso go\'aamo maaliyadeed oo wanaagsan',
    'welcome.next': 'Xiga',
    'welcome.skip': 'Boodbood',
    'welcome.getStarted': 'Bilow',
    
    'auth.login': 'Gal',
    'auth.signup': 'Isdiiwaangeli',
    'auth.signupSubtitle': 'Isdiiwaangeli si aad u maamulto maaliyadaada',
    'auth.email': 'Iimayl',
    'auth.password': 'Erayga Sirta',
    'auth.confirmPassword': 'Xaqiiji Erayga Sirta',
    'auth.forgotPassword': 'Ma ilowday Erayga Sirta?',
    'auth.rememberMe': 'I Xusuuso',
    'auth.noAccount': 'Ma lihid akoon?',
    'auth.haveAccount': 'Akoon ma leedahay?',
    'auth.signOut': 'Ka Bax',
    'auth.acceptTerms': 'Waan aqbalay',
    'auth.termsOfService': 'Shuruudaha Adeegga',
    'auth.privacyPolicy': 'Qaanuunka Sirta',
    
    'home.welcome': 'Ku soo dhawoow',
    'home.totalBalance': 'Wadarta Haraaga',
    'home.totalDeficit': 'Wadarta Yaraanta',
    'home.income': 'Dakhli',
    'home.expense': 'Kharash',
    'home.recentTransactions': 'Wax-ka-beddelka Dhawaan',
    'home.viewAll': 'Arag Dhammaan',
    'home.financialNews': 'Wararka Maaliyadeed',
    
    'transaction.add': 'Ku Dar Wax-ka-beddel',
    'transaction.amount': 'Qadarka',
    'transaction.category': 'Qaybta',
    'transaction.description': 'Sharaxaad',
    'transaction.save': 'Kaydi',
    
    'settings.title': 'Dejinta',
    'settings.appearance': 'MUUQAALKA',
    'settings.language': 'Luqad',
    'settings.theme': 'Mawduuc',
    'settings.account': 'AKOON',
    'settings.information': 'MACLUUMAAD',
    
    'common.save': 'Kaydi',
    'common.cancel': 'Jooji',
    'common.delete': 'Tirtir',
    'common.loading': 'Soo raraya...',
    'common.user': 'Isticmaale',
  },
  
  fr: {
    // French translations
    'welcome.title1': 'Suivez Vos Finances',
    'welcome.subtitle1': 'Prenez le contrôle de votre argent avec un budget intelligent et un suivi des dépenses',
    'welcome.title2': 'Définissez des Objectifs Budgétaires',
    'welcome.subtitle2': 'Créez des budgets, surveillez les dépenses et atteignez vos objectifs financiers',
    'welcome.title3': 'Restez Informé',
    'welcome.subtitle3': 'Obtenez des informations, des actualités et des conseils pour prendre de meilleures décisions financières',
    'welcome.next': 'Suivant',
    'welcome.skip': 'Passer',
    'welcome.getStarted': 'Commencer',
    
    'auth.login': 'Connexion',
    'auth.signup': 'S\'inscrire',
    'auth.signupSubtitle': 'Inscrivez-vous pour commencer à gérer vos finances',
    'auth.email': 'Email',
    'auth.password': 'Mot de passe',
    'auth.confirmPassword': 'Confirmer le mot de passe',
    'auth.haveAccount': 'Vous avez déjà un compte?',
    'auth.noAccount': 'Vous n\'avez pas de compte?',
    'auth.signOut': 'Déconnexion',
    'auth.acceptTerms': 'J\'accepte les',
    'auth.termsOfService': 'Conditions d\'utilisation',
    'auth.privacyPolicy': 'Politique de confidentialité',
    
    'home.welcome': 'Bon retour',
    'home.totalBalance': 'Solde Total',
    'home.totalDeficit': 'Déficit Total',
    'home.income': 'Revenu',
    'home.expense': 'Dépense',
    'home.recentTransactions': 'Transactions Récentes',
    'home.viewAll': 'Voir Tout',
    'home.financialNews': 'Actualités Financières',
    
    'transaction.add': 'Ajouter Transaction',
    'transaction.amount': 'Montant',
    'transaction.category': 'Catégorie',
    'transaction.description': 'Description',
    'transaction.save': 'Enregistrer',
    
    'budget.title': 'Budgets',
    'budget.create': 'Créer Budget',
    
    'settings.title': 'Paramètres',
    'settings.appearance': 'APPARENCE',
    'settings.language': 'Langue',
    'settings.theme': 'Thème',
    'settings.account': 'COMPTE',
    'settings.information': 'INFORMATION',
    
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.delete': 'Supprimer',
    'common.loading': 'Chargement...',
    'common.success': 'Succès',
    'common.error': 'Erreur',
    'common.user': 'Utilisateur',
  },
  
  es: {
    // Spanish translations
    'welcome.title1': 'Rastrea Tus Finanzas',
    'welcome.subtitle1': 'Toma el control de tu dinero con presupuesto inteligente y seguimiento de gastos',
    'welcome.title2': 'Establece Metas de Presupuesto',
    'welcome.subtitle2': 'Crea presupuestos, monitorea gastos y alcanza tus metas financieras',
    'welcome.title3': 'Mantente Informado',
    'welcome.subtitle3': 'Obtén información, noticias y consejos para tomar mejores decisiones financieras',
    'welcome.next': 'Siguiente',
    'welcome.skip': 'Saltar',
    'welcome.getStarted': 'Comenzar',
    
    'auth.login': 'Iniciar Sesión',
    'auth.signup': 'Registrarse',
    'auth.signupSubtitle': 'Regístrate para comenzar a administrar tus finanzas',
    'auth.email': 'Correo Electrónico',
    'auth.password': 'Contraseña',
    'auth.confirmPassword': 'Confirmar Contraseña',
    'auth.haveAccount': '¿Ya tienes una cuenta?',
    'auth.noAccount': '¿No tienes una cuenta?',
    'auth.signOut': 'Cerrar Sesión',
    'auth.acceptTerms': 'Acepto los',
    'auth.termsOfService': 'Términos de Servicio',
    'auth.privacyPolicy': 'Política de Privacidad',
    
    'home.welcome': 'Bienvenido de nuevo',
    'home.totalBalance': 'Saldo Total',
    'home.totalDeficit': 'Déficit Total',
    'home.income': 'Ingreso',
    'home.expense': 'Gasto',
    'home.recentTransactions': 'Transacciones Recientes',
    'home.viewAll': 'Ver Todo',
    'home.financialNews': 'Noticias Financieras',
    
    'transaction.add': 'Agregar Transacción',
    'transaction.amount': 'Cantidad',
    'transaction.category': 'Categoría',
    'transaction.description': 'Descripción',
    'transaction.save': 'Guardar',
    
    'budget.title': 'Presupuestos',
    'budget.create': 'Crear Presupuesto',
    
    'settings.title': 'Configuración',
    'settings.appearance': 'APARIENCIA',
    'settings.language': 'Idioma',
    'settings.theme': 'Tema',
    'settings.account': 'CUENTA',
    'settings.information': 'INFORMACIÓN',
    
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.delete': 'Eliminar',
    'common.loading': 'Cargando...',
    'common.success': 'Éxito',
    'common.error': 'Error',
    'common.user': 'Usuario',
  },
};
