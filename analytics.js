(() => {
    const measurementId = document.currentScript.dataset.measurementId;
    const { protocol, hostname, pathname } = window.location;

    if (!measurementId || protocol !== 'https:' || hostname !== 'ujjwaljoshi.com' ||
        !['/', '/index.html'].includes(pathname)) return;

    if (!/^G-[A-Z0-9]{10}$/.test(measurementId)) {
        console.warn('Analytics disabled: invalid GA4 measurement ID.');
        return;
    }

    const privacyChoices = [navigator.doNotTrack, window.doNotTrack, navigator.msDoNotTrack];
    if (navigator.globalPrivacyControl === true ||
        privacyChoices.some(value => value === '1' || value === 'yes') ||
        window[`ga-disable-${measurementId}`] === true ||
        window.siteAnalyticsLayer) return;

    window.siteAnalyticsLayer = [];
    function gtag() {
        window.siteAnalyticsLayer.push(arguments);
    }

    gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: 'none',
        page_location: 'https://ujjwaljoshi.com/',
        page_title: 'Ujjwal Joshi',
        page_referrer: '',
        ignore_referrer: true
    });
    gtag('event', 'page_view', {
        send_to: measurementId,
        page_location: 'https://ujjwaljoshi.com/',
        page_title: 'Ujjwal Joshi',
        page_referrer: ''
    });

    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}&l=siteAnalyticsLayer`;
    document.head.appendChild(tag);
})();
