const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../analytics.js'), 'utf8');
const html = readFileSync(join(__dirname, '../index.html'), 'utf8');
const configuredId = 'G-TESTONLY01'; // Offline fixture, never a deployed measurement ID.

function run({ measurementId = configuredId, url = 'https://ujjwaljoshi.com/', navigator = {}, globals = {} } = {}) {
    const scripts = [];
    const warnings = [];
    const window = { location: new URL(url), ...globals };
    const document = {
        currentScript: { dataset: { measurementId } },
        title: 'Private document title',
        referrer: 'https://referrer.example/?email=private@example.com',
        createElement(name) {
            assert.equal(name, 'script');
            return {};
        },
        head: { appendChild: script => scripts.push(script) }
    };
    const context = vm.createContext({
        window, document, navigator,
        console: { warn: message => warnings.push(message) }
    });
    vm.runInContext(source, context);
    const commands = () => JSON.parse(JSON.stringify(window.siteAnalyticsLayer || [])).map(Object.values);
    return { scripts, warnings, window, commands, rerun: () => vm.runInContext(source, context) };
}

test('checked-in configuration is disabled and the obsolete tracker is absent', () => {
    assert.match(html, /<script defer src="analytics\.js" data-measurement-id=""><\/script>/);
    assert.doesNotMatch(html, /UA-\d|analytics\.com\/analytics\.js|ga\('send'/);
    const result = run({ measurementId: '' });
    assert.deepEqual(result.scripts, []);
    assert.deepEqual(result.commands(), []);
    assert.deepEqual(result.warnings, []);
});

test('malformed configuration fails closed with a diagnostic', () => {
    const result = run({ measurementId: 'not-a-measurement-id' });
    assert.deepEqual(result.scripts, []);
    assert.deepEqual(result.commands(), []);
    assert.equal(result.warnings.length, 1);
});

for (const url of [
    'http://ujjwaljoshi.com/',
    'https://www.ujjwaljoshi.com/',
    'https://joshiujjwal.github.io/mywebsite/',
    'http://localhost:8000/',
    'file:///index.html',
    'https://preview.example/',
    'https://ujjwaljoshi.com/private/person@example.com'
]) {
    test(`does not initialize on ${url}`, () => {
        const result = run({ url });
        assert.deepEqual(result.scripts, []);
        assert.deepEqual(result.commands(), []);
    });
}

for (const choices of [
    { navigator: { globalPrivacyControl: true } },
    { navigator: { doNotTrack: '1' } },
    { navigator: { doNotTrack: 'yes' } },
    { navigator: { msDoNotTrack: '1' } },
    { globals: { doNotTrack: '1' } },
    { globals: { [`ga-disable-${configuredId}`]: true } }
]) {
    test(`privacy choice prevents all Google requests: ${JSON.stringify(choices)}`, () => {
        const result = run(choices);
        assert.deepEqual(result.scripts, []);
        assert.deepEqual(result.commands(), []);
    });
}

for (const path of ['/', '/index.html']) {
    test(`configured ${path} queues one sanitized page view without network access`, () => {
        const result = run({
            url: `https://ujjwaljoshi.com${path}?email=private@example.com&q=secret&token=secret&utm_campaign=secret#sensitive-fragment`,
            navigator: { doNotTrack: '0' }
        });
        assert.equal(result.scripts.length, 1);
        assert.equal(result.scripts[0].src,
            `https://www.googletagmanager.com/gtag/js?id=${configuredId}&l=siteAnalyticsLayer`);
        assert.equal(result.scripts[0].async, true);
        assert.equal(result.scripts[0].referrerPolicy, 'no-referrer');

        const commands = result.commands();
        assert.deepEqual(commands.map(command => command[0]), ['consent', 'js', 'config', 'event']);
        assert.deepEqual(commands[0], ['consent', 'default', {
            ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
        }]);
        assert.equal(commands[2][1], configuredId);
        assert.deepEqual(commands[2][2], {
            send_page_view: false,
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
            cookie_domain: 'none',
            page_location: 'https://ujjwaljoshi.com/',
            page_title: 'Ujjwal Joshi',
            page_referrer: '',
            ignore_referrer: true
        });
        assert.deepEqual(commands[3], ['event', 'page_view', {
            send_to: configuredId,
            page_location: 'https://ujjwaljoshi.com/',
            page_title: 'Ujjwal Joshi',
            page_referrer: ''
        }]);
        assert.doesNotMatch(JSON.stringify(commands), /private@example|secret|sensitive-fragment|Private document|referrer\.example|email=|token=|utm_/);

        result.rerun();
        assert.equal(result.scripts.length, 1);
        assert.equal(result.commands().filter(command => command[0] === 'event').length, 1);
    });
}
