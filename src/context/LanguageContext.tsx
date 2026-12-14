import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { appConfig, applyVenueBranding } from "../config/appConfig";

export type Language = "en" | "ar";

export function getSavedLanguage(): Language | null {
  const saved = localStorage.getItem("language");
  return saved === "ar" || saved === "en" ? saved : null;
}

export function applyLanguagePreference(language: Language) {
  localStorage.setItem("language", language);
  document.documentElement.lang = language;
  document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
}

export const translations = {
  en: {
    // Navbar & Sidebar
    appName: "",
    appSub: appConfig.appSubtitle,
    jobs: "Dashboard",
    archiveTable: "Repair History",
    profits: "Financials",
    adminMode: "Admin & Staff",
    profile: "Profile Settings",
    addPhoneType: "Add Device Type",
    maintenanceNav: "Equipment Maintenance",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    logout: "Logout",
    toggleSidebar: "Toggle Sidebar",
    switchLanguage: "العربية",

    // Login Page
    welcomeBack: "Welcome Back",
    createAccountTitle: "Create Account",
    signInDesc: "Sign in to your account to continue",
    createAccountDesc: "Create a new account to get started",
    fullNameLabel: "Full Name",
    fullNamePlaceholder: "Enter your full name",
    loginLabel: "Username or email",
    emailLabel: "Email Address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "••••••••",
    signInBtn: "Sign In",
    createAccountBtn: "Create Account",
    dontHaveAccount: "Don't have an account?",
    alreadyHaveAccount: "Already have an account?",
    signUpLink: "Sign up",
    signInLink: "Sign in",
    loginSuccess: "Login successful! Redirecting...",
    accountCreatedSuccess: "Account created! Redirecting to login...",
    footerCopyright: "",

    // Search & Filter
    searchPlaceholder: "Search customer, item, category, or staff…",
    searchAnyField: "Search in all fields",
    advancedSearch: "Advanced Search (Dates)",
    dateInFrom: "From Start Time",
    dateInTo: "To Start Time",
    dateOutFrom: "From End Time",
    dateOutTo: "To End Time",
    resetAllFilters: "Reset Filters",
    todayIn: "Started Today",
    todayOut: "Ended Today",
    thisMonthIn: "This Month",
    underMaintenance: "Open Repairs",
    addJob: "New Repair Ticket",
    printReport: "Print Receipt / Report",
    showingRecords: "Showing",
    records: "repairs",

    // Table Columns
    colId: "ID",
    colDateIn: "Received At",
    colCustomerName: "Customer Name",
    colCustomerPhone: "Customer Phone",
    colDeviceType: "Brand",
    optionalBrand: "Brand (optional)",
    repairCategory: "Repair Category",
    repairCategoryPlaceholder: "e.g. Laptop or Appliance",
    uncategorizedRepair: "Uncategorized",
    colVendor: "Model or Item Name",
    colIssue: "Reported Issue",
    colCost: "Total Price",
    colTechnician: "Staff Member",
    colDateOut: "Picked Up At",
    colNotes: "Additional Notes",
    colActions: "Actions",

    // Actions & Buttons
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    checkout: "Device Pickup",
    repairComment: "Repair Comment",
    repairCommentSaveError: "Could not save the repair comment.",
    copy: "Copy",
    copied: "Copied!",

    // Home & General Headers
    homeTitle: "Repair Dashboard",
    homeSub: "Manage device intake, open repairs, and customer pickups.",
    todaysRevenue: "Today's Revenue",
    activeSessionsCard: "Open Repairs",
    completedTodayCard: "Picked Up Today",
    currentCapacityCard: "Categories in Repair",
    live: "Live",
    inProgress: "In Repair",
    checkedOut: "Picked Up",
    occupancy: "Occupancy",
    activeCount: "active",
    sessionsCount: "repairs",
    activeGamingSessions: "Open Repair Tickets",
    activeSessionsSub: "Track devices from intake through pickup.",
    currentDevices: "Current Devices",
    ticketLayout: "Ticket layout",
    caseDetails: "Case Details",
    amountPaid: "Amount Paid",
    remainingBalance: "Remaining to Collect",
    paymentNotRecorded: "Not recorded",
    paymentAmountInput: "Total received (EGP)",
    receivedFromCustomer: "Received from Customer (EGP)",
    invalidWholePaymentAmount: "Enter a valid amount in whole EGP using digits only.",
    invalidPaymentAmount: "Enter a non-negative amount with up to two decimal places.",
    paymentSaveError: "Could not save the payment amount.",
    closeCaseDetails: "Close",
    ticketGridView: "Grid view",
    ticketListView: "List view",
    archivedTickets: "Archived Tickets",
    archivedTicketsSub: "Tickets on hold while you wait for parts.",
    waitingForParts: "Waiting for Parts",
    noArchivedTickets: "No archived tickets.",
    archiveTicket: "Archive Ticket",
    confirmArchiveTicket: "Archive this repair ticket?",
    confirmArchiveTicketDescription: "The ticket will move to Archived Tickets. You can return it to Current Devices at any time.",
    returnTicket: "Return to Current Devices",
    updatingTicket: "Updating ticket…",
    ticketArchiveError: "Could not move the ticket. Try again.",
    activeBadgeText: "Active",
    allStationsTab: "All Categories",
    activeSessionBadge: "In Repair",
    warning5MinsBadge: " 5 MINS REMAINING!",
    overtimeBadge: " OVERTIME / DELAYED",
    cardCustomerLabel: "Customer:",
    cardShiftStaffLabel: "Shift Staff:",
    timeRemainingLabel: "Time Remaining",
    overdueDelayLabel: "Overdue Delay Time",
    addSnacksBtn: "Add Parts",
    partsCatalog: "Parts Catalog",
    assignPart: "Assign to Repair",
    currentRepairTicket: "Current repair ticket",
    selectCurrentRepair: "Choose a repair ticket",
    noCurrentRepairs: "There are no current repairs to assign this part to.",
    loadingCurrentRepairs: "Loading current repairs…",
    assignPartError: "Could not assign the part.",
    partAssignedToRepair: "Part assigned to ticket",
    loadingStockParts: "Loading parts…",
    noCatalogParts: "No parts have been added to the catalog.",
    noActiveStations: "No open repairs in this category.",
    startNewSessionPrompt: "Create a repair ticket when a device comes in.",

    // Search Page Header
    searchTitle: "Repair History",
    searchSub: "Filter repairs by date or customer and print receipts.",

    // Maintenance Page
    maintTitle: "Shop Equipment Maintenance",
    maintSub: "Track shop equipment repairs and maintenance expenses.",
    logMaint: "Log Device Maintenance",
    editMaintLog: "Edit Maintenance Log",
    maintModalDesc: "Log equipment maintenance and cost.",
    devicesDown: "Devices Currently Down",
    outOfService: "Out of Service",
    totalExpenses: "Total Repair Expenses",
    profitDeducted: "Profit Deducted",
    fixedRestored: "Fixed / Restored",
    ready: "Ready",
    searchMaintPlaceholder: "Search station or repair details...",
    filterAll: "All",
    filterDown: "Down",
    filterFixed: "Fixed",
    colStationDevice: "Equipment Name",
    colStatus: "Status",
    colRepairIssue: "Repair Issue / Notes",
    colCostEgp: "Cost (EGP)",
    colLoggedDate: "Logged Date",
    downForMaint: "Down for Maintenance",
    fixedReady: "Repaired / Ready",
    loadingMaintLogs: "Loading maintenance logs...",
    noMaintLogs: "No maintenance records found.",

    // Dialogs
    deviceCheckIn: "New Repair Ticket",
    deviceCheckInDesc: "Record customer details, the item and its category, the issue, and any payment received.",
    checkOutDetails: "Repair Receipt & Pickup",
    checkOutDetailsDesc: "Review the labor charge and parts before pickup.",
    editRecord: "Edit Repair Ticket",
    editRecordDesc: "Update device, service, and billing details.",
    addVendor: "Add Model",
    addVendorDesc: "Manage model suggestions.",
    deleteConfirmTitle: "Delete Repair Ticket",
    deleteConfirmDesc: "Delete this repair ticket from the records?",

    // Profits Page
    profitsTitle: "Revenue & Expenses",
    profitsSub: "Track 24-hour cycle revenue, employee sales contributions, and archived snapshots",
    byDateOut: "By Date Out",
    byDateIn: "By Date In",
    monthLabel: "Month",
    todaysNetProfit: "Today's Net Profit",
    monthNetProfit: "Total Month Net Profit",
    allTimeNetProfit: "All-Time Net Profit",
    overall: "Overall",
    grossRevenue: "Gross Revenue",
    equipmentRepairs: "Equipment Repairs",
    completedSessionsCount: "Completed Repairs",
    totalLoggedSessions: "Total Repair Tickets",
    dailyProfitHistory: "Daily Profit History",
    preservedProfitRecords: "Preserved profit records for each day of the selected month",
    activeDays: "active days",
    loadingProfitHistory: "Loading profit history...",
    noProfitRecordsMonth: "No profit records found for this month.",
    todayTag: "Today",
    staffSalesContributions: "Staff Sales Contributions",
    employeeRevenueBreakdown: "Revenue breakdown generated per employee shift",
    techProfitTitle: "Repair Revenue by Staff Member",
    revenueContribPerTech: "Completed repairs and share of revenue",
    noTechDataMonth: "No technician data for this month.",
    ofMonthTotal: "of month total",
    viewReceipt: "Receipt",
    todayProfit: "24h Current Cycle Profit",
    monthlyProfit: "Monthly Total Profit",
    allTimeProfit: "All-Time Historical Revenue",
    resetDailyProfit: "24h Shift Reset & Archive",
    profitHistory: "24-Hour Archived Cycle Summaries",
    resetConfirmTitle: "Confirm 24-Hour Cycle Reset",
    resetConfirmDesc: "This will archive current 24h revenue into historical records and reset the active daily counter.",

    // Admin Page
    adminTitle: "Admin & Employee Performance",
    adminSub: "Track employee shift performance, active staff sales leaderboard, and control permissions",
    addNewUser: "Add Employee Account",
    registeredUsers: "System Staff & Employees",
    userName: "Employee Name",
    emailAddress: "Email Address",
    role: "Role",
    createdAt: "Joined Date",
    adminRole: "Admin",
    userRole: "Staff / Employee",
    editUser: "Edit Employee",
    makeAdmin: "Make Admin",
    makeUser: "Remove Admin",
    confirmDeleteUser: "Confirm Delete Employee Account",
    resetDatabaseTitle: "Database Factory Reset & Wipe",
    resetDatabaseSub: "Purge all session logs, beverage orders, financial daily resets, and maintenance records while preserving admin accounts.",
    wipeDatabaseBtn: "Wipe & Reset Entire Database",
    confirmResetDbTitle: " Danger Zone: Confirm Database Reset",
    confirmResetDbDesc: "This action will permanently delete all session history, snacks orders, repair logs, and non-admin staff accounts. This action CANNOT be undone.",
    enterTechPassword: "Enter Admin / Tech Password to authorize wipe:",
    wipeAllDataBtn: "Wipe All Data Permanently",

    // Profile Page
    profileTitle: "Profile Configuration",
    profileSub: "Manage your personal details, profile avatar color, and account password",
    accountSettings: "Account Settings & App Preferences",
    fullName: "Full Name",
    saveChanges: "Save Changes",
    appPreferences: "App Preferences",
    currency: "Currency",
    language: "Language",
    english: "English",
    arabic: "العربية (Arabic)",
    avatarColor: "Profile Avatar Color",
    avatarColorSub: "Select a theme color for your profile icon in the sidebar and top navbar",
    changePassword: "Change Password",
    newPassword: "New Password",
    confirmPassword: "Confirm New Password",
    passwordLeaveBlank: "Leave blank if you don't wish to change your password",
    administrator: "Administrator",
  },
  ar: {
    // Navbar & Sidebar
    appName: "",
    appSub: appConfig.appSubtitleAr || appConfig.appSubtitle,
    jobs: "لوحة التحكم",
    archiveTable: "سجل الإصلاحات",
    profits: "الحسابات والأرباح",
    adminMode: "الموظفين والإدارة",
    profile: "إعدادات الحساب",
    addPhoneType: "إضافة فئة جهاز",
    maintenanceNav: "صيانة الأعطال",
    lightMode: "الوضع الفاتح",
    darkMode: "الوضع الداكن",
    logout: "تسجيل الخروج",
    toggleSidebar: "تبديل القائمة",
    switchLanguage: "English",

    // Login Page
    welcomeBack: "مرحباً بعودتك",
    createAccountTitle: "إنشاء حساب جديد",
    signInDesc: "قم بتسجيل الدخول لمتابعة إدارة الصالة",
    createAccountDesc: "أدخل بياناتك لإنشاء حساب جديد في النظام",
    fullNameLabel: "الاسم بالكامل",
    fullNamePlaceholder: "أدخل اسمك بالكامل",
    loginLabel: "اسم المستخدم أو البريد الإلكتروني",
    emailLabel: "البريد الإلكتروني",
    emailPlaceholder: "name@example.com",
    passwordLabel: "كلمة المرور",
    passwordPlaceholder: "••••••••",
    signInBtn: "تسجيل الدخول",
    createAccountBtn: "إنشاء الحساب",
    dontHaveAccount: "ليس لديك حساب؟",
    alreadyHaveAccount: "لديك حساب بالفعل؟",
    signUpLink: "إنشاء حساب",
    signInLink: "تسجيل الدخول",
    loginSuccess: "تم تسجيل الدخول بنجاح! جاري التوجيه...",
    accountCreatedSuccess: "تم إنشاء الحساب بنجاح! جاري التوجيه لتسجيل الدخول...",
    footerCopyright: "",

    // Search & Filter
    searchPlaceholder: "ابحث عن عميل أو عنصر أو فئة أو موظف…",
    searchAnyField: "البحث في جميع البيانات",
    advancedSearch: "البحث المتقدم والتواريخ",
    dateInFrom: "من تاريخ البدء",
    dateInTo: "إلى تاريخ البدء",
    dateOutFrom: "من تاريخ الانتهاء",
    dateOutTo: "إلى تاريخ الانتهاء",
    resetAllFilters: "إعادة ضبط التصفية",
    todayIn: "بدأت اليوم",
    todayOut: "انتهت اليوم",
    thisMonthIn: "جلسات الشهر",
    underMaintenance: "الإصلاحات المفتوحة",
    addJob: "طلب إصلاح جديد",
    printReport: "طباعة التقرير / الفاتورة",
    showingRecords: "عرض",
    records: "إصلاحات",

    // Table Columns
    colId: "#",
    colDateIn: "وقت الاستلام",
    colCustomerName: "اسم العميل",
    colCustomerPhone: "رقم الهاتف",
    colDeviceType: "العلامة التجارية",
    optionalBrand: "العلامة التجارية (اختياري)",
    repairCategory: "فئة الإصلاح",
    repairCategoryPlaceholder: "مثل حاسوب محمول أو جهاز منزلي",
    uncategorizedRepair: "بدون فئة",
    colVendor: "الموديل أو اسم العنصر",
    colIssue: "العطل المبلّغ عنه",
    colCost: "المبلغ الإجمالي",
    colTechnician: "الموظف المسؤول",
    colDateOut: "وقت التسليم",
    colNotes: "ملاحظات إضافية",
    colActions: "الإجراءات",

    // Actions & Buttons
    save: "حفظ البيانات",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    checkout: "تسليم الجهاز",
    repairComment: "ملاحظات الإصلاح",
    repairCommentSaveError: "تعذر حفظ ملاحظات الإصلاح.",
    copy: "نسخ",
    copied: "تم النسخ!",

    // Home & General Headers
    homeTitle: "لوحة الإصلاحات",
    homeSub: "إدارة استلام الأجهزة وطلبات الإصلاح وتسليمها للعملاء.",
    todaysRevenue: "أرباح اليوم",
    activeSessionsCard: "الإصلاحات المفتوحة",
    completedTodayCard: "الأجهزة المسلّمة اليوم",
    currentCapacityCard: "فئات الإصلاح المفتوحة",
    live: "مباشر",
    inProgress: "قيد الإصلاح",
    checkedOut: "تم التسليم",
    occupancy: "الإشغال",
    activeCount: "نشط",
    sessionsCount: "إصلاحات",
    activeGamingSessions: "طلبات الإصلاح المفتوحة",
    activeSessionsSub: "تابع الأجهزة من الاستلام حتى التسليم.",
    currentDevices: "الأجهزة الحالية",
    ticketLayout: "تخطيط الطلبات",
    caseDetails: "تفاصيل الحالة",
    amountPaid: "المبلغ المدفوع",
    remainingBalance: "المبلغ المتبقي للتحصيل",
    paymentNotRecorded: "لم يُسجَّل",
    paymentAmountInput: "إجمالي المبلغ المستلم (ج.م.)",
    receivedFromCustomer: "المبلغ المستلم من العميل (ج.م.)",
    invalidWholePaymentAmount: "أدخل مبلغًا صحيحًا بالجنيه المصري باستخدام الأرقام فقط.",
    invalidPaymentAmount: "أدخل مبلغًا غير سالب بمنزلتين عشريتين كحد أقصى.",
    paymentSaveError: "تعذّر حفظ المبلغ المدفوع.",
    closeCaseDetails: "إغلاق",
    ticketGridView: "عرض شبكي",
    ticketListView: "عرض القائمة",
    archivedTickets: "الطلبات المؤرشفة",
    archivedTicketsSub: "الطلبات المعلقة لحين توفر قطع الغيار.",
    waitingForParts: "بانتظار قطع الغيار",
    noArchivedTickets: "لا توجد طلبات مؤرشفة.",
    archiveTicket: "أرشفة الطلب",
    confirmArchiveTicket: "هل تريد أرشفة طلب الإصلاح؟",
    confirmArchiveTicketDescription: "سينتقل الطلب إلى الطلبات المؤرشفة. يمكنك إعادته إلى الأجهزة الحالية في أي وقت.",
    returnTicket: "إعادة إلى الأجهزة الحالية",
    updatingTicket: "جارٍ تحديث الطلب…",
    ticketArchiveError: "تعذّر نقل الطلب. حاول مرة أخرى.",
    activeBadgeText: "نشط",
    allStationsTab: "جميع الفئات",
    activeSessionBadge: "قيد الإصلاح",
    warning5MinsBadge: " متبقي ٥ دقائق فقط!",
    overtimeBadge: " تجاوز الوقت المحدد",
    cardCustomerLabel: "العميل / اللاعب:",
    cardShiftStaffLabel: "الموظف المسؤول:",
    timeRemainingLabel: "الوقت المتبقي للجلسة",
    overdueDelayLabel: "وقت التأخير الإضافي",
    addSnacksBtn: "إضافة قطع غيار",
    partsCatalog: "كتالوج قطع الغيار",
    assignPart: "إضافة إلى طلب إصلاح",
    currentRepairTicket: "طلب الإصلاح الحالي",
    selectCurrentRepair: "اختر طلب إصلاح",
    noCurrentRepairs: "لا توجد طلبات إصلاح حالية لإضافة هذه القطعة.",
    loadingCurrentRepairs: "جارٍ تحميل طلبات الإصلاح الحالية…",
    assignPartError: "تعذّر إضافة القطعة إلى طلب الإصلاح.",
    partAssignedToRepair: "تمت إضافة القطعة إلى الطلب",
    loadingStockParts: "جارٍ تحميل قطع الغيار…",
    noCatalogParts: "لم تُضَف أي قطع غيار إلى الكتالوج.",
    noActiveStations: "لا توجد إصلاحات مفتوحة في هذه الفئة.",
    startNewSessionPrompt: "سجّل طلب إصلاح عند استلام جهاز.",

    // Search Page Header
    searchTitle: "سجل الإصلاحات",
    searchSub: "صفِّ الإصلاحات حسب التاريخ أو العميل واطبع الفواتير.",

    // Maintenance Page
    maintTitle: "صيانة معدات المركز",
    maintSub: "تابع إصلاحات معدات المركز وتكاليف صيانتها.",
    logMaint: "تسجيل صيانة جديدة",
    editMaintLog: "تعديل سجل الصيانة",
    maintModalDesc: "سجّل صيانة المعدات وتكاليفها.",
    devicesDown: "أجهزة معطلة حالياً",
    outOfService: "خارج الخدمة",
    totalExpenses: "إجمالي مصاريف الصيانة",
    profitDeducted: "مخصوم من الأرباح",
    fixedRestored: "تم الإصلاح / جاهز",
    ready: "جاهز",
    searchMaintPlaceholder: "بحث عن جهاز أو تفاصيل الصيانة...",
    filterAll: "الكل",
    filterDown: "معطل",
    filterFixed: "تم الإصلاح",
    colStationDevice: "اسم المعدّة",
    colStatus: "الحالة",
    colRepairIssue: "سبب العطل / الملاحظات",
    colCostEgp: "التكلفة (جنيه)",
    colLoggedDate: "تاريخ التسجيل",
    downForMaint: "تحت الصيانة والمعاينة",
    fixedReady: "تم الإصلاح / جاهز",
    loadingMaintLogs: "جاري تحميل سجلات الصيانة...",
    noMaintLogs: "لا توجد سجلات صيانة حالياً.",

    // Dialogs
    deviceCheckIn: "طلب إصلاح جديد",
    deviceCheckInDesc: "سجّل بيانات العميل والعنصر وفئته والعطل وأي مبلغ مستلم.",
    checkOutDetails: "فاتورة الإصلاح والتسليم",
    checkOutDetailsDesc: "راجع أجرة الإصلاح وقطع الغيار قبل التسليم.",
    editRecord: "تعديل طلب الإصلاح",
    editRecordDesc: "عدّل تفاصيل الجهاز والخدمة والتكلفة.",
    addVendor: "إضافة موديل",
    addVendorDesc: "إدارة موديلات الهواتف.",
    deleteConfirmTitle: "حذف طلب الإصلاح",
    deleteConfirmDesc: "هل تريد حذف طلب الإصلاح من السجل؟",

    // Profits Page
    profitsTitle: "الإيرادات والمصروفات",
    profitsSub: "متابعة أرباح الـ 24 ساعة، مبيعات الموظفين والشفتات، والسجلات المؤرشفة",
    byDateOut: "بحسب تاريخ الانتهاء",
    byDateIn: "بحسب تاريخ البدء",
    monthLabel: "الشهر",
    todaysNetProfit: "صافي أرباح اليوم",
    monthNetProfit: "صافي أرباح الشهر الحالي",
    allTimeNetProfit: "صافي الأرباح الإجمالي",
    overall: "إجمالي",
    grossRevenue: "الإيرادات الكلية:",
    equipmentRepairs: "صيانة وتصليح أجهزة:",
    completedSessionsCount: "الإصلاحات المكتملة",
    totalLoggedSessions: "إجمالي طلبات الإصلاح",
    dailyProfitHistory: "سجل الأرباح اليومي",
    preservedProfitRecords: "سجل أرباح كل يوم تفصيلياً خلال الشهر المSelected",
    activeDays: "أيام عمل نشطة",
    loadingProfitHistory: "جاري تحميل سجل الأرباح...",
    noProfitRecordsMonth: "لا توجد سجلات أرباح لهذا الشهر.",
    todayTag: "اليوم",
    staffSalesContributions: "مبيعات الموظفين والشفتات",
    employeeRevenueBreakdown: "إحصائيات الإيرادات والمبيعات المحققة لكل موظف",
    techProfitTitle: "إيرادات الإصلاحات حسب الموظف",
    revenueContribPerTech: "عدد الإصلاحات المكتملة ونسبة الإيرادات",
    noTechDataMonth: "لا توجد بيانات موظفين لهذا الشهر.",
    ofMonthTotal: "من إجمالي أرباح الشهر",
    viewReceipt: "الفاتورة",
    todayProfit: "أرباح الشفت الحالي (24 ساعة)",
    monthlyProfit: "إجمالي أرباح الشهر",
    allTimeProfit: "إجمالي الأرباح الكلي",
    resetDailyProfit: "تصفير وأرشفة أرباح 24 ساعة",
    profitHistory: "سجل الدورات المؤرشفة",
    resetConfirmTitle: "تأكيد تصفير الدورة المالية",
    resetConfirmDesc: "سيتم نقل الأرباح الحالية إلى الأرشيف وتصفير العداد للـ 24 ساعة القادمة.",

    // Admin Page
    adminTitle: "الموظفين وتقييم الأداء",
    adminSub: "متابعة أداء الموظفين في الشفت ومبيعات كل موظف وصلاحيات النظام",
    addNewUser: "إضافة حساب موظف جديد",
    registeredUsers: "قائمة الموظفين والكاشير",
    userName: "اسم الموظف",
    emailAddress: "البريد الإلكتروني",
    role: "الصلاحية",
    createdAt: "تاريخ الإنشاء",
    adminRole: "مسؤول نظام",
    userRole: "موظف / كاشير",
    editUser: "تعديل الموظف",
    makeAdmin: "منح صلاحية أدمن",
    makeUser: "إلغاء صلاحية أدمن",
    confirmDeleteUser: "تأكيد حذف حساب الموظف",
    resetDatabaseTitle: "تصفير وإعادة ضبط قاعدة البيانات",
    resetDatabaseSub: "مسح كافة الجلسات والطلبات وسجلات الصيانة والحسابات اليومية مع الإبقاء على حسابات الآدمن فقط.",
    wipeDatabaseBtn: "تصفير ومسح قاعدة البيانات بالكامل",
    confirmResetDbTitle: " منطقة الخطر: تأكيد تصفير قاعدة البيانات",
    confirmResetDbDesc: "هذا الإجراء سيقوم بمسح كافة سجلات الجلسات والمشروبات والمصاريف والموظفين غير الأدمن نهائياً ولا يمكن التراجع عنه.",
    enterTechPassword: "أدخل كلمة مرور الأدمن / الفني للتأكيد:",
    wipeAllDataBtn: "تصفير ومسح كافة البيانات نهائياً",

    // Profile Page
    profileTitle: "إعدادات الحساب",
    profileSub: "تخصيص بياناتك الشخصية، لغة النظام، ولون الحساب",
    accountSettings: "إعدادات الحساب والتطبيقات",
    fullName: "الاسم بالكامل",
    saveChanges: "حفظ التغييرات",
    appPreferences: "تفضيلات النظام",
    currency: "العملة",
    language: "اللغة",
    english: "English",
    arabic: "العربية",
    avatarColor: "لون أيقونة الحساب",
    avatarColorSub: "اختر اللون المفضل لأيقونة حسابك في الشريط الجانبي والعلوي",
    changePassword: "تغيير كلمة المرور",
    newPassword: "كلمة المرور الجديدة",
    confirmPassword: "تأكيد كلمة المرور",
    passwordLeaveBlank: "اتركه فارغاً إذا كنت لا تريد تغيير كلمة المرور",
    administrator: "مسؤول النظام",
  },
};

export type TranslationKey = keyof typeof translations.en;

interface LanguageContextType {
  updateAppNames: (names: { nameEn: string; nameAr: string }) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [names, setNames] = useState(() => ({
    nameEn: appConfig.appName, nameAr: appConfig.appNameAr || appConfig.appName,
  }));
  const updateAppNames: LanguageContextType["updateAppNames"] = (next) => {
    applyVenueBranding({ ...next, logoUrl: appConfig.logoUrl });
    setNames(next);
  };
  const [language, setLanguageState] = useState<Language>(() => getSavedLanguage() ?? "en");

  useEffect(() => {
    applyLanguagePreference(language);
    document.title = language === "ar" ? names.nameAr : names.nameEn;
  }, [language, names]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === "en" ? "ar" : "en"));
  };

  const t = (key: TranslationKey): string => {
    if (key === "appName") return language === "ar" ? names.nameAr : names.nameEn;
    if (key === "footerCopyright") return language === "ar" ? appConfig.copyrightTextAr || appConfig.copyrightText : appConfig.copyrightText;
    return translations[language][key] || translations.en[key] || key;
  };

  const isRtl = language === "ar";

  return (
    <LanguageContext.Provider value={{ language, updateAppNames, setLanguage, toggleLanguage, t, isRtl }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
