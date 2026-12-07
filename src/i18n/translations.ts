export type TranslationKey =
  | 'tabs.home'
  | 'tabs.orders'
  | 'tabs.earnings'
  | 'tabs.profile'
  | 'home.hello'
  | 'home.quickActions'
  | 'home.active'
  | 'home.recent'
  | 'home.dailySummary'
  | 'home.support'
  | 'home.goOfflineTitle'
  | 'home.goOfflineBody'
  | 'home.goOfflineConfirm'
  | 'home.stayOnline'
  | 'home.pendingToday'
  | 'home.deliveredToday'
  | 'home.monthDelivered'
  | 'home.lifetime'
  | 'home.monthFees'
  | 'home.codHeld'
  | 'home.noActive'
  | 'home.noRecent'
  | 'home.todayFees'
  | 'home.feesNote'
  | 'home.history'
  | 'orders.title'
  | 'orders.all'
  | 'orders.inProgress'
  | 'orders.completed'
  | 'orders.viewDetails'
  | 'orders.empty'
  | 'orders.distance'
  | 'orders.addressPending'
  | 'orders.backHome'
  | 'earnings.title'
  | 'earnings.sub'
  | 'earnings.today'
  | 'earnings.yesterday'
  | 'earnings.week'
  | 'earnings.month'
  | 'earnings.lifetime'
  | 'earnings.custom'
  | 'earnings.fees'
  | 'earnings.bonuses'
  | 'earnings.deductions'
  | 'earnings.net'
  | 'earnings.pendingPayout'
  | 'earnings.paid'
  | 'earnings.cod'
  | 'earnings.breakdown'
  | 'earnings.empty'
  | 'earnings.notConfigured'
  | 'earnings.apply'
  | 'earnings.missing'
  | 'notifications.title'
  | 'notifications.markAll'
  | 'notifications.empty'
  | 'notifications.openOrder'
  | 'notifications.notAssigned'
  | 'history.title'
  | 'history.empty'
  | 'history.all'
  | 'history.delivered'
  | 'history.cancelled'
  | 'history.rejected'
  | 'history.active'
  | 'history.fee'
  | 'cod.title'
  | 'cod.unsubmitted'
  | 'cod.meta'
  | 'cod.eligible'
  | 'cod.noneEligible'
  | 'cod.submit'
  | 'cod.submitting'
  | 'cod.history'
  | 'cod.noHistory'
  | 'cod.selectOne'
  | 'cod.submitted'
  | 'map.title'
  | 'map.enableLocation'
  | 'map.onWay'
  | 'map.noActive'
  | 'map.noActiveHint'
  | 'map.openTracking'
  | 'map.stepAssigned'
  | 'map.stepPicked'
  | 'map.stepOnWay'
  | 'map.stepDelivered'
  | 'map.you'
  | 'tracking.title'
  | 'tracking.inProgress'
  | 'tracking.waitingGps'
  | 'tracking.destination'
  | 'tracking.offline'
  | 'gps.active'
  | 'gps.permission'
  | 'gps.disabled'
  | 'gps.network'
  | 'gps.paused'
  | 'earnings.codNote'
  | 'earnings.deliveryFeesNote'
  | 'edit.title'
  | 'edit.changePhoto'
  | 'edit.allowed'
  | 'edit.fullName'
  | 'edit.email'
  | 'edit.address'
  | 'edit.vehicle'
  | 'edit.vehicleReg'
  | 'edit.emergencyName'
  | 'edit.emergencyPhone'
  | 'edit.phoneHint'
  | 'edit.save'
  | 'edit.saving'
  | 'edit.password'
  | 'edit.currentPassword'
  | 'edit.newPassword'
  | 'edit.updatePassword'
  | 'edit.documents'
  | 'edit.uploadId'
  | 'edit.uploadLicense'
  | 'edit.uploadVehicle'
  | 'edit.updated'
  | 'register.title'
  | 'register.sub'
  | 'register.fullName'
  | 'register.email'
  | 'register.password'
  | 'register.phone'
  | 'register.vehicle'
  | 'register.pharmacy'
  | 'register.uploadId'
  | 'register.uploadLicense'
  | 'register.submit'
  | 'register.submitting'
  | 'register.backSignIn'
  | 'order.title'
  | 'order.customer'
  | 'order.noPhone'
  | 'order.call'
  | 'order.address'
  | 'order.liveTracking'
  | 'order.summary'
  | 'order.payment'
  | 'order.paymentCod'
  | 'order.messages'
  | 'order.messageThread'
  | 'order.messagePlaceholder'
  | 'order.sendMessage'
  | 'order.rejectReason'
  | 'order.decline'
  | 'order.codNote'
  | 'order.otpTitle'
  | 'order.otpVerified'
  | 'order.otpRequired'
  | 'order.otpOptional'
  | 'order.sendOtp'
  | 'order.resendOtp'
  | 'order.arrived'
  | 'order.enterOtp'
  | 'order.verifyOtp'
  | 'order.proofTitle'
  | 'order.proofRequired'
  | 'order.proofOptional'
  | 'order.proofNone'
  | 'order.preview'
  | 'order.retryPreview'
  | 'order.closePreview'
  | 'order.addPhoto'
  | 'order.exceptionTitle'
  | 'order.exceptionHint'
  | 'order.exceptionNote'
  | 'order.exceptionSubmit'
  | 'order.working'
  | 'order.verifyToDeliver'
  | 'order.proofToDeliver'
  | 'order.noActions'
  | 'order.ex.customer_unavailable'
  | 'order.ex.incorrect_address'
  | 'order.ex.customer_not_answering'
  | 'order.ex.customer_refused'
  | 'order.ex.order_damaged'
  | 'order.ex.cannot_reach_destination'
  | 'order.ex.other'
  | 'signin.brand'
  | 'signin.welcome'
  | 'signin.sub'
  | 'signin.email'
  | 'signin.password'
  | 'signin.remember'
  | 'signin.forgot'
  | 'signin.button'
  | 'signin.join'
  | 'profile.title'
  | 'profile.account'
  | 'profile.edit'
  | 'profile.history'
  | 'profile.cod'
  | 'profile.notifications'
  | 'profile.callPharmacy'
  | 'profile.dailySummary'
  | 'profile.support'
  | 'profile.settings'
  | 'profile.language'
  | 'profile.theme'
  | 'profile.themeLight'
  | 'profile.themeDark'
  | 'profile.logout'
  | 'profile.logoutTitle'
  | 'profile.logoutBody'
  | 'profile.cancel'
  | 'profile.gpsPing'
  | 'availability.online'
  | 'availability.offline'
  | 'availability.break'
  | 'availability.onBreakTitle'
  | 'availability.onBreakBody'
  | 'nav.maps'
  | 'nav.waze'
  | 'nav.eta'
  | 'support.title'
  | 'support.subtitle'
  | 'support.subject'
  | 'support.message'
  | 'support.send'
  | 'support.sent'
  | 'summary.title'
  | 'summary.subtitle'
  | 'summary.delivered'
  | 'summary.pending'
  | 'summary.fees'
  | 'summary.cod'
  | 'summary.trips'
  | 'status.assigned'
  | 'status.preparing'
  | 'status.outForDelivery'
  | 'status.delivered'
  | 'status.cancelled'
  | 'action.confirm'
  | 'action.pickup'
  | 'action.deliver'
  | 'common.loading'
  | 'common.error'
  | 'common.back';

const en: Record<TranslationKey, string> = {
  'tabs.home': 'Home',
  'tabs.orders': 'Orders',
  'tabs.earnings': 'Earnings',
  'tabs.profile': 'Profile',
  'home.hello': 'Hello',
  'home.quickActions': 'Quick actions',
  'home.active': 'Active assignments',
  'home.recent': 'Recent deliveries',
  'home.dailySummary': 'Daily summary',
  'home.support': 'Support',
  'home.goOfflineTitle': 'Go offline?',
  'home.goOfflineBody':
    'New assignments may not be offered while you are offline. Live GPS still follows active deliveries only.',
  'home.goOfflineConfirm': 'Go offline',
  'home.stayOnline': 'Stay online',
  'home.pendingToday': 'Pending today',
  'home.deliveredToday': 'Delivered today',
  'home.monthDelivered': 'Month delivered',
  'home.lifetime': 'Lifetime',
  'home.monthFees': 'Month fees',
  'home.codHeld': 'COD held',
  'home.noActive': 'No active assigned orders.',
  'home.noRecent': 'No completed deliveries yet.',
  'home.todayFees': 'Today · associated delivery fees',
  'home.feesNote': 'Customer delivery charges on completed trips — not rider salary',
  'home.history': 'History',
  'orders.title': 'Assigned Orders',
  'orders.all': 'All',
  'orders.inProgress': 'In Progress',
  'orders.completed': 'Completed',
  'orders.viewDetails': 'View Details',
  'orders.empty': 'No assigned orders. Admin assigns deliveries from the portal.',
  'orders.distance': 'Distance',
  'orders.addressPending': 'Address pending',
  'orders.backHome': 'Back to Home',
  'earnings.title': 'My Earnings',
  'earnings.sub':
    'Verified delivery-fee totals from your completed orders. COD cash is shown separately and is never counted as pay.',
  'earnings.today': 'Today',
  'earnings.yesterday': 'Yesterday',
  'earnings.week': 'Week',
  'earnings.month': 'Month',
  'earnings.lifetime': 'Lifetime',
  'earnings.custom': 'Custom',
  'earnings.fees': 'Associated delivery fees',
  'earnings.bonuses': 'Bonuses',
  'earnings.deductions': 'Deductions',
  'earnings.net': 'Net earnings',
  'earnings.pendingPayout': 'Pending payout',
  'earnings.paid': 'Paid amount',
  'earnings.cod': 'COD on trips (not earnings)',
  'earnings.breakdown': 'Per-order breakdown',
  'earnings.empty': 'No delivered orders in this range.',
  'earnings.notConfigured': 'Not configured',
  'earnings.apply': 'Apply range',
  'earnings.missing': 'Missing payout infrastructure',
  'notifications.title': 'Notifications',
  'notifications.markAll': 'Mark all read',
  'notifications.empty': 'No notifications yet.',
  'notifications.openOrder': 'Open order',
  'notifications.notAssigned': 'Order no longer assigned to you',
  'history.title': 'Delivery history',
  'history.empty': 'No history for this filter.',
  'history.all': 'All',
  'history.delivered': 'Delivered',
  'history.cancelled': 'Cancelled',
  'history.rejected': 'Rejected',
  'history.active': 'Active',
  'history.fee': 'Fee',
  'cod.title': 'COD cash wallet',
  'cod.unsubmitted': 'Unsubmitted COD',
  'cod.meta': 'Only collected COD deliveries appear here. Online-paid orders are excluded.',
  'cod.eligible': 'Eligible for cash submission',
  'cod.noneEligible': 'No unsubmitted COD collections.',
  'cod.submit': 'Submit selected',
  'cod.submitting': 'Submitting…',
  'cod.history': 'Submission history',
  'cod.noHistory': 'No cash submissions yet.',
  'cod.selectOne': 'Select at least one collected COD order',
  'cod.submitted': 'Cash submitted',
  'map.title': 'Live Tracking',
  'map.enableLocation': 'Enable location to show the live map.',
  'map.onWay': 'On the way',
  'map.noActive': 'No active delivery',
  'map.noActiveHint': 'Assigned in-progress orders will appear here.',
  'map.openTracking': 'Open order tracking',
  'map.stepAssigned': 'Assigned',
  'map.stepPicked': 'Picked Up',
  'map.stepOnWay': 'On the Way',
  'map.stepDelivered': 'Delivered',
  'map.you': 'You',
  'tracking.title': 'Live Tracking',
  'tracking.inProgress': 'In Progress',
  'tracking.waitingGps': 'Waiting for GPS…',
  'tracking.destination': 'Customer destination',
  'tracking.offline':
    'You are offline. Turn Online on in Profile to publish live GPS for this order.',
  'gps.active': 'Live GPS sharing',
  'gps.permission': 'Location permission needed',
  'gps.disabled': 'Device GPS is off',
  'gps.network': 'Network issue — GPS will retry',
  'gps.paused': 'Live GPS paused (no active delivery)',
  'earnings.codNote': 'COD is pharmacy cash for handover — never counted as rider pay.',
  'earnings.deliveryFeesNote':
    'Associated delivery fees are customer charges on your trips, not confirmed rider salary.',
  'edit.title': 'Edit profile',
  'edit.changePhoto': 'Change photo',
  'edit.allowed': 'Allowed details',
  'edit.fullName': 'Full name',
  'edit.email': 'Email',
  'edit.address': 'Address',
  'edit.vehicle': 'Vehicle type',
  'edit.vehicleReg': 'Vehicle registration',
  'edit.emergencyName': 'Emergency contact name',
  'edit.emergencyPhone': 'Emergency phone',
  'edit.phoneHint': 'Phone number changes require Admin verification and are not editable here.',
  'edit.save': 'Save profile',
  'edit.saving': 'Saving…',
  'edit.password': 'Password',
  'edit.currentPassword': 'Current password',
  'edit.newPassword': 'New password (min 8)',
  'edit.updatePassword': 'Update password',
  'edit.documents': 'Documents',
  'edit.uploadId': 'Upload ID document',
  'edit.uploadLicense': 'Upload license',
  'edit.uploadVehicle': 'Upload vehicle document',
  'edit.updated': 'Profile updated.',
  'register.title': 'Join as Rider',
  'register.sub':
    'Submit your application for admin approval. Pending and rejected accounts cannot access deliveries.',
  'register.fullName': 'Full name',
  'register.email': 'Email',
  'register.password': 'Password (min 6)',
  'register.phone': 'Phone',
  'register.vehicle': 'Vehicle',
  'register.pharmacy': 'Preferred pharmacy',
  'register.uploadId': 'Upload ID document',
  'register.uploadLicense': 'Upload driving license',
  'register.submit': 'Submit application',
  'register.submitting': 'Submitting…',
  'register.backSignIn': 'Back to sign in',
  'order.title': 'Order Details',
  'order.customer': 'Customer',
  'order.noPhone': 'No phone on file',
  'order.call': 'Call',
  'order.address': 'Delivery Address',
  'order.liveTracking': 'Open live tracking',
  'order.summary': 'Order Summary',
  'order.payment': 'Payment Method',
  'order.paymentCod': 'Cash (COD)',
  'order.messages': 'Messages',
  'order.messageThread': 'Message customer / pharmacy thread',
  'order.messagePlaceholder': 'Send a short update',
  'order.sendMessage': 'Send message',
  'order.rejectReason': 'Rejection reason',
  'order.decline': 'Decline assignment',
  'order.codNote': 'Collection note (optional)',
  'order.otpTitle': 'Customer delivery OTP',
  'order.otpVerified': 'OTP verified for this order.',
  'order.otpRequired':
    'OTP verification is required before delivery. Mark Arrived to email a code to the customer, then enter the 6-digit code they tell you. This app never shows the OTP.',
  'order.otpOptional':
    'Optional unless the server requires OTP. Mark Arrived to email a code, then enter the code the customer tells you.',
  'order.sendOtp': 'Send OTP email',
  'order.resendOtp': 'Resend OTP email',
  'order.arrived': 'Arrived — send OTP email',
  'order.enterOtp': 'Enter 6-digit OTP from customer',
  'order.verifyOtp': 'Verify OTP',
  'order.proofTitle': 'Proof of delivery',
  'order.proofRequired': 'A delivery photo is required before completion.',
  'order.proofOptional':
    'Optional unless the server requires proof. Photos are stored privately and are not public URLs.',
  'order.proofNone': 'No proofs uploaded yet.',
  'order.preview': 'Preview',
  'order.retryPreview': 'Retry preview',
  'order.closePreview': 'Close preview',
  'order.addPhoto': 'Add delivery photo',
  'order.exceptionTitle': 'Report delivery problem',
  'order.exceptionHint':
    'Does not mark the order delivered. Admin is notified to resolve or reassign.',
  'order.exceptionNote': 'Optional details',
  'order.exceptionSubmit': 'Submit issue to admin',
  'order.working': 'Working…',
  'order.verifyToDeliver': 'Verify OTP to deliver',
  'order.proofToDeliver': 'Upload proof to deliver',
  'order.noActions': 'No further rider actions for this status.',
  'order.ex.customer_unavailable': 'Customer unavailable',
  'order.ex.incorrect_address': 'Incorrect / incomplete address',
  'order.ex.customer_not_answering': 'Customer not answering',
  'order.ex.customer_refused': 'Customer refused delivery',
  'order.ex.order_damaged': 'Order damaged',
  'order.ex.cannot_reach_destination': 'Cannot reach destination',
  'order.ex.other': 'Other issue',
  'signin.brand': 'Hera Pharmacy',
  'signin.welcome': 'Welcome Rider',
  'signin.sub': 'Sign in to continue delivering orders.',
  'signin.email': 'Email / Phone',
  'signin.password': 'Password',
  'signin.remember': 'Remember me',
  'signin.forgot': 'Contact admin for password help',
  'signin.button': 'Sign In',
  'signin.join': 'Join as Rider',
  'profile.title': 'Profile',
  'profile.account': 'Account',
  'profile.edit': 'Edit profile',
  'profile.history': 'Delivery history',
  'profile.cod': 'COD cash wallet',
  'profile.notifications': 'Notifications',
  'profile.callPharmacy': 'Call pharmacy',
  'profile.dailySummary': 'Daily summary',
  'profile.support': 'Help & support',
  'profile.settings': 'App settings',
  'profile.language': 'Language',
  'profile.theme': 'Theme',
  'profile.themeLight': 'Light',
  'profile.themeDark': 'Dark',
  'profile.logout': 'Log out',
  'profile.logoutTitle': 'Log out?',
  'profile.logoutBody':
    'You will go offline and stop receiving new assignments on this device until you sign in again.',
  'profile.cancel': 'Cancel',
  'profile.gpsPing': 'Send GPS ping now',
  'availability.online': 'Online',
  'availability.offline': 'Offline',
  'availability.break': 'On break',
  'availability.onBreakTitle': 'Start break?',
  'availability.onBreakBody':
    'You stay signed in, but GPS pauses and auto-assignments skip you until you resume.',
  'nav.maps': 'Google Maps',
  'nav.waze': 'Waze',
  'nav.eta': 'Est. travel',
  'support.title': 'Help & support',
  'support.subtitle': 'Message the pharmacy desk or call them directly.',
  'support.subject': 'Subject',
  'support.message': 'Message',
  'support.send': 'Send to desk',
  'support.sent': 'Support request sent',
  'summary.title': 'Daily summary',
  'summary.subtitle': "Today's verified activity for your rider account.",
  'summary.delivered': 'Delivered today',
  'summary.pending': 'Pending today',
  'summary.fees': 'Delivery fees today',
  'summary.cod': 'COD held (not earnings)',
  'summary.trips': 'Trips logged today',
  'status.assigned': 'Assigned',
  'status.preparing': 'Preparing',
  'status.outForDelivery': 'Out for Delivery',
  'status.delivered': 'Delivered',
  'status.cancelled': 'Cancelled',
  'action.confirm': 'Start Delivery',
  'action.pickup': 'Mark Picked Up',
  'action.deliver': 'Mark Delivered',
  'common.loading': 'Loading…',
  'common.error': 'Something went wrong',
  'common.back': 'Back',
};

const ur: Record<TranslationKey, string> = {
  'tabs.home': 'ہوم',
  'tabs.orders': 'آرڈرز',
  'tabs.earnings': 'کمائی',
  'tabs.profile': 'پروفائل',
  'home.hello': 'السلام',
  'home.quickActions': 'فوری اقدامات',
  'home.active': 'فعال آرڈرز',
  'home.recent': 'حالیہ ڈیلیوریز',
  'home.dailySummary': 'روزانہ خلاصہ',
  'home.support': 'مدد',
  'home.goOfflineTitle': 'آف لائن جائیں؟',
  'home.goOfflineBody':
    'GPS رک جائے گا اور نئے آرڈرز نہیں ملیں گے جب تک آپ آف لائن ہیں۔',
  'home.goOfflineConfirm': 'آف لائن جائیں',
  'home.stayOnline': 'آن لائن رہیں',
  'home.pendingToday': 'آج باقی',
  'home.deliveredToday': 'آج ڈیلیورڈ',
  'home.monthDelivered': 'مہینہ ڈیلیورڈ',
  'home.lifetime': 'کل',
  'home.monthFees': 'مہینہ فیس',
  'home.codHeld': 'COD محفوظ',
  'home.noActive': 'کوئی فعال آرڈر نہیں۔',
  'home.noRecent': 'ابھی کوئی مکمل ڈیلیوری نہیں۔',
  'home.todayFees': 'آج · وابستہ ڈیلیوری فیس',
  'home.feesNote': 'مکمل ٹرپس کی کسٹمر ڈیلیوری چارجز — رائڈر تنخواہ نہیں',
  'home.history': 'ہسٹری',
  'orders.title': 'تفویض شدہ آرڈرز',
  'orders.all': 'سب',
  'orders.inProgress': 'جاری',
  'orders.completed': 'مکمل',
  'orders.viewDetails': 'تفصیل دیکھیں',
  'orders.empty': 'کوئی تفویض شدہ آرڈر نہیں۔ ایڈمن پورٹل سے اسائن کرتا ہے۔',
  'orders.distance': 'فاصلہ',
  'orders.addressPending': 'ایڈریس دستیاب نہیں',
  'orders.backHome': 'ہوم پر واپس',
  'earnings.title': 'میری کمائی',
  'earnings.sub':
    'مکمل آرڈرز کی تصدیق شدہ ڈیلیوری فیس۔ COD الگ دکھایا جاتا ہے اور کمائی نہیں گنا جاتا۔',
  'earnings.today': 'آج',
  'earnings.yesterday': 'کل',
  'earnings.week': 'ہفتہ',
  'earnings.month': 'مہینہ',
  'earnings.lifetime': 'کل',
  'earnings.custom': 'کسٹم',
  'earnings.fees': 'وابستہ ڈیلیوری فیس',
  'earnings.bonuses': 'بونس',
  'earnings.deductions': 'کٹوتیاں',
  'earnings.net': 'خالص کمائی',
  'earnings.pendingPayout': 'زیر التوا ادائیگی',
  'earnings.paid': 'ادا شدہ رقم',
  'earnings.cod': 'ٹرپس پر COD (کمائی نہیں)',
  'earnings.breakdown': 'آرڈر وار تفصیل',
  'earnings.empty': 'اس مدت میں کوئی ڈیلیورڈ آرڈر نہیں۔',
  'earnings.notConfigured': 'ترتیب نہیں',
  'earnings.apply': 'لاگو کریں',
  'earnings.missing': 'ادائیگی کے قواعد موجود نہیں',
  'notifications.title': 'نوٹیفکیشنز',
  'notifications.markAll': 'سب پڑھا نشان',
  'notifications.empty': 'ابھی کوئی نوٹیفکیشن نہیں۔',
  'notifications.openOrder': 'آرڈر کھولیں',
  'notifications.notAssigned': 'آرڈر اب آپ کو تفویض نہیں',
  'history.title': 'ڈیلیوری ہسٹری',
  'history.empty': 'اس فلٹر کے لیے ہسٹری نہیں۔',
  'history.all': 'سب',
  'history.delivered': 'ڈیلیورڈ',
  'history.cancelled': 'منسوخ',
  'history.rejected': 'مسترد',
  'history.active': 'فعال',
  'history.fee': 'فیس',
  'cod.title': 'COD والٹ',
  'cod.unsubmitted': 'غیر جمع COD',
  'cod.meta': 'صرف جمع شدہ COD ڈیلیوریز یہاں ہیں۔ آن لائن ادائیگی والے آرڈرز شامل نہیں۔',
  'cod.eligible': 'کیش جمع کے اہل',
  'cod.noneEligible': 'کوئی غیر جمع COD نہیں۔',
  'cod.submit': 'منتخب جمع کریں',
  'cod.submitting': 'جمع ہو رہا ہے…',
  'cod.history': 'جمع کی ہسٹری',
  'cod.noHistory': 'ابھی کوئی کیش جمع نہیں۔',
  'cod.selectOne': 'کم از کم ایک COD آرڈر منتخب کریں',
  'cod.submitted': 'کیش جمع ہو گیا',
  'map.title': 'لائیو ٹریکنگ',
  'map.enableLocation': 'لائیو نقشہ کے لیے لوکیشن آن کریں۔',
  'map.onWay': 'راستے میں',
  'map.noActive': 'کوئی فعال ڈیلیوری نہیں',
  'map.noActiveHint': 'جاری تفویض شدہ آرڈرز یہاں دکھیں گے۔',
  'map.openTracking': 'آرڈر ٹریکنگ کھولیں',
  'map.stepAssigned': 'تفویض',
  'map.stepPicked': 'اٹھا لیا',
  'map.stepOnWay': 'راستے میں',
  'map.stepDelivered': 'ڈیلیورڈ',
  'map.you': 'آپ',
  'tracking.title': 'لائیو ٹریکنگ',
  'tracking.inProgress': 'جاری',
  'tracking.waitingGps': 'GPS کا انتظار…',
  'tracking.destination': 'کسٹمر منزل',
  'tracking.offline':
    'آپ آف لائن ہیں۔ اس آرڈر کے لیے لائیو GPS بھیجنے پروفائل میں آن لائن کریں۔',
  'gps.active': 'لائیو GPS شیئرنگ',
  'gps.permission': 'لوکیشن اجازت درکار',
  'gps.disabled': 'ڈیوائس GPS بند ہے',
  'gps.network': 'نیٹ ورک مسئلہ — GPS دوبارہ کوشش کرے گا',
  'gps.paused': 'لائیو GPS موقوف (کوئی فعال ڈیلیوری نہیں)',
  'earnings.codNote': 'COD فارمیسی کیش ہے — رائیڈر کی کمائی نہیں۔',
  'earnings.deliveryFeesNote':
    'وابستہ ڈیلیوری فیس کسٹمر چارجز ہیں، تصدیق شدہ رائیڈر تنخواہ نہیں۔',
  'edit.title': 'پروفائل ترمیم',
  'edit.changePhoto': 'تصویر بدلیں',
  'edit.allowed': 'اجازت شدہ تفصیلات',
  'edit.fullName': 'پورا نام',
  'edit.email': 'ای میل',
  'edit.address': 'ایڈریس',
  'edit.vehicle': 'گاڑی کی قسم',
  'edit.vehicleReg': 'گاڑی رجسٹریشن',
  'edit.emergencyName': 'ایمرجنسی رابطہ نام',
  'edit.emergencyPhone': 'ایمرجنسی فون',
  'edit.phoneHint': 'فون نمبر ایڈمن تصدیق کے بغیر یہاں نہیں بدل سکتا۔',
  'edit.save': 'پروفائل محفوظ',
  'edit.saving': 'محفوظ ہو رہا ہے…',
  'edit.password': 'پاس ورڈ',
  'edit.currentPassword': 'موجودہ پاس ورڈ',
  'edit.newPassword': 'نیا پاس ورڈ (کم از کم 8)',
  'edit.updatePassword': 'پاس ورڈ اپڈیٹ',
  'edit.documents': 'دستاویزات',
  'edit.uploadId': 'شناختی دستاویز اپلوڈ',
  'edit.uploadLicense': 'لائسنس اپلوڈ',
  'edit.uploadVehicle': 'گاڑی دستاویز اپلوڈ',
  'edit.updated': 'پروفائل اپڈیٹ ہو گیا۔',
  'register.title': 'رائڈر کے طور پر شامل ہوں',
  'register.sub':
    'ایڈمن منظوری کے لیے درخواست دیں۔ زیر یا مسترد اکاؤنٹس ڈیلیوری نہیں کر سکتے۔',
  'register.fullName': 'پورا نام',
  'register.email': 'ای میل',
  'register.password': 'پاس ورڈ (کم از کم 6)',
  'register.phone': 'فون',
  'register.vehicle': 'گاڑی',
  'register.pharmacy': 'پسندیدہ فارمیسی',
  'register.uploadId': 'شناختی دستاویز اپلوڈ',
  'register.uploadLicense': 'ڈرائیونگ لائسنس اپلوڈ',
  'register.submit': 'درخواست جمع کریں',
  'register.submitting': 'جمع ہو رہی ہے…',
  'register.backSignIn': 'سائن ان پر واپس',
  'order.title': 'آرڈر تفصیل',
  'order.customer': 'کسٹمر',
  'order.noPhone': 'فون دستیاب نہیں',
  'order.call': 'کال',
  'order.address': 'ڈیلیوری ایڈریس',
  'order.liveTracking': 'لائیو ٹریکنگ کھولیں',
  'order.summary': 'آرڈر خلاصہ',
  'order.payment': 'ادائیگی کا طریقہ',
  'order.paymentCod': 'کیش (COD)',
  'order.messages': 'پیغامات',
  'order.messageThread': 'کسٹمر / فارمیسی پیغام',
  'order.messagePlaceholder': 'مختصر اپڈیٹ بھیجیں',
  'order.sendMessage': 'پیغام بھیجیں',
  'order.rejectReason': 'مسترد کرنے کی وجہ',
  'order.decline': 'اسائنمنٹ مسترد',
  'order.codNote': 'جمع نوٹ (اختیاری)',
  'order.otpTitle': 'کسٹمر ڈیلیوری OTP',
  'order.otpVerified': 'اس آرڈر کے لیے OTP تصدیق شدہ۔',
  'order.otpRequired':
    'ڈیلیوری سے پہلے OTP ضروری ہے۔ Arrived دبا کر کسٹمر کو ای میل کوڈ بھیجیں، پھر 6 ہندسوں کا کوڈ درج کریں۔ یہ ایپ OTP نہیں دکھاتی۔',
  'order.otpOptional':
    'جب تک سرور نہ مانگے اختیاری۔ Arrived سے ای میل کوڈ بھیجیں، پھر کسٹمر کا کوڈ درج کریں۔',
  'order.sendOtp': 'OTP ای میل بھیجیں',
  'order.resendOtp': 'OTP ای میل دوبارہ بھیجیں',
  'order.arrived': 'پہنچ گیا — OTP ای میل بھیجیں',
  'order.enterOtp': 'کسٹمر کا 6 ہندسی OTP درج کریں',
  'order.verifyOtp': 'OTP تصدیق',
  'order.proofTitle': 'ڈیلیوری ثبوت',
  'order.proofRequired': 'مکمل کرنے سے پہلے ڈیلیوری فوٹو ضروری ہے۔',
  'order.proofOptional':
    'جب تک سرور نہ مانگے اختیاری۔ تصاویر نجی محفوظ ہوتی ہیں، عوامی لنک نہیں۔',
  'order.proofNone': 'ابھی کوئی ثبوت اپلوڈ نہیں۔',
  'order.preview': 'پیش نظارہ',
  'order.retryPreview': 'پیش نظارہ دوبارہ',
  'order.closePreview': 'پیش نظارہ بند',
  'order.addPhoto': 'ڈیلیوری فوٹو شامل',
  'order.exceptionTitle': 'ڈیلیوری مسئلہ رپورٹ',
  'order.exceptionHint':
    'آرڈر ڈیلیورڈ نہیں ہوتا۔ ایڈمن کو حل یا دوبارہ تفویض کے لیے مطلع کیا جاتا ہے۔',
  'order.exceptionNote': 'اختیاری تفصیل',
  'order.exceptionSubmit': 'ایڈمن کو مسئلہ بھیجیں',
  'order.working': 'کام جاری…',
  'order.verifyToDeliver': 'ڈیلیور کے لیے OTP تصدیق',
  'order.proofToDeliver': 'ڈیلیور کے لیے ثبوت اپلوڈ',
  'order.noActions': 'اس سٹیٹس کے لیے مزید رائڈر کارروائی نہیں۔',
  'order.ex.customer_unavailable': 'کسٹمر دستیاب نہیں',
  'order.ex.incorrect_address': 'غلط / نامکمل ایڈریس',
  'order.ex.customer_not_answering': 'کسٹمر جواب نہیں دے رہا',
  'order.ex.customer_refused': 'کسٹمر نے ڈیلیوری سے انکار',
  'order.ex.order_damaged': 'آرڈر خراب',
  'order.ex.cannot_reach_destination': 'منزل تک پہنچ نہیں سکتے',
  'order.ex.other': 'دیگر مسئلہ',
  'signin.brand': 'ہیرا فارمیسی',
  'signin.welcome': 'خوش آمدید رائڈر',
  'signin.sub': 'ڈیلیوری جاری رکھنے کے لیے سائن ان کریں۔',
  'signin.email': 'ای میل / فون',
  'signin.password': 'پاس ورڈ',
  'signin.remember': 'مجھے یاد رکھیں',
  'signin.forgot': 'پاس ورڈ مدد کے لیے ایڈمن سے رابطہ کریں',
  'signin.button': 'سائن ان',
  'signin.join': 'رائڈر کے طور پر شامل ہوں',
  'profile.title': 'پروفائل',
  'profile.account': 'اکاؤنٹ',
  'profile.edit': 'پروفائل ترمیم',
  'profile.history': 'ڈیلیوری ہسٹری',
  'profile.cod': 'COD والٹ',
  'profile.notifications': 'نوٹیفکیشنز',
  'profile.callPharmacy': 'فارمیسی کال',
  'profile.dailySummary': 'روزانہ خلاصہ',
  'profile.support': 'مدد اور سپورٹ',
  'profile.settings': 'ایپ سیٹنگز',
  'profile.language': 'زبان',
  'profile.theme': 'تھیم',
  'profile.themeLight': 'روشنی',
  'profile.themeDark': 'تاریک',
  'profile.logout': 'لاگ آؤٹ',
  'profile.logoutTitle': 'لاگ آؤٹ کریں؟',
  'profile.logoutBody':
    'آپ آف لائن ہو جائیں گے اور دوبارہ سائن ان تک نئے آرڈرز نہیں ملیں گے۔',
  'profile.cancel': 'منسوخ',
  'profile.gpsPing': 'ابھی GPS بھیجیں',
  'availability.online': 'آن لائن',
  'availability.offline': 'آف لائن',
  'availability.break': 'بریک پر',
  'availability.onBreakTitle': 'بریک شروع کریں؟',
  'availability.onBreakBody':
    'آپ سائن ان رہیں گے، مگر GPS رکے گا اور آٹو اسائنمنٹ نہیں ملے گی۔',
  'nav.maps': 'گوگل میپس',
  'nav.waze': 'ویز',
  'nav.eta': 'اندازاً سفر',
  'support.title': 'مدد اور سپورٹ',
  'support.subtitle': 'فارمیسی ڈیسک کو پیغام بھیجیں یا براہِ راست کال کریں۔',
  'support.subject': 'موضوع',
  'support.message': 'پیغام',
  'support.send': 'ڈیسک کو بھیجیں',
  'support.sent': 'سپورٹ درخواست بھیج دی گئی',
  'summary.title': 'روزانہ خلاصہ',
  'summary.subtitle': 'آج کی تصدیق شدہ سرگرمی۔',
  'summary.delivered': 'آج ڈیلیورڈ',
  'summary.pending': 'آج باقی',
  'summary.fees': 'آج کی ڈیلیوری فیس',
  'summary.cod': 'COD محفوظ (کمائی نہیں)',
  'summary.trips': 'آج کی ٹرپس',
  'status.assigned': 'تفویض',
  'status.preparing': 'تیاری',
  'status.outForDelivery': 'ڈیلیوری پر',
  'status.delivered': 'ڈیلیورڈ',
  'status.cancelled': 'منسوخ',
  'action.confirm': 'ڈیلیوری شروع',
  'action.pickup': 'اٹھا لیا نشان',
  'action.deliver': 'ڈیلیورڈ نشان',
  'common.loading': 'لوڈ ہو رہا ہے…',
  'common.error': 'کچھ غلط ہو گیا',
  'common.back': 'واپس',
};

export const translations = { en, ur };

export function translate(lang: 'en' | 'ur', key: TranslationKey): string {
  return translations[lang][key] || translations.en[key] || key;
}
