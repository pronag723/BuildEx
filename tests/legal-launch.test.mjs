import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";


const read = (path) => readFileSync(path, "utf8");
const auth = read("app/auth/components/AuthCard.jsx");
const authCopy = read("lib/i18n/messages/en/auth.mjs");
const legalDocs = read("app/legal/documents.js");
const legalApi = read("lib/legal/api.js");

const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:])\/\/.*$/gm, "$1");

const HOME_COPY = [
  "app/home/data.js",
  "app/home/components/HeroSection.jsx",
  "app/home/components/HowItWorksSection.jsx",
  "app/home/components/WhyBuildExSection.jsx",
  "app/builders/components/CatalogPage.jsx",
  "app/home/components/SiteFooter.jsx",
  "lib/i18n/messages/en/about.mjs",
  "lib/i18n/messages/en/footer.mjs"
].map((path) => [path, stripComments(read(path))]);

const RU_HOME_COPY = [
  "lib/i18n/messages/ru/about.mjs",
  "lib/i18n/messages/ru/footer.mjs"
].map((path) => [path, stripComments(read(path))]);

const escapeForRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("the legal center covers the four documents the site still has", () => {
  for (const title of [
    "Terms of Use",
    "Privacy and Storage Policy",
    "Community and Copyright Policy",
    "Legal & Contact Notice"
  ]) {
    assert.match(legalDocs, new RegExp(escapeForRegExp(title)));
  }
  assert.match(legalDocs, /not affiliated with, endorsed by, sponsored by, or approved by Mojang Studios or Microsoft/);
});

test("the withdrawn payment, seller and licence documents are gone", () => {
  for (const title of [
    "Payment, Final-Sale and Dispute Policy",
    "Builder and Studio Terms",
    "Ready-Made Build License"
  ]) {
    assert.doesNotMatch(legalDocs, new RegExp(escapeForRegExp(title)));
  }
  assert.doesNotMatch(legalDocs, /funds are protected|protected until completion|escrow service|final sale/i);
  assert.doesNotMatch(legalApi, /recordCheckoutAcceptance|record_checkout_acceptance/);
});

test("the terms say what BuildEx is, and what it is not responsible for", () => {
  assert.match(legalDocs, /BuildEx is a directory/);
  assert.match(legalDocs, /BuildEx is not a party to any agreement between a client and a builder/);
  assert.match(legalDocs, /does not process, hold, escrow, transfer, release, or refund money/);
  assert.match(legalDocs, /does not verify a builder's identity/);
  assert.match(legalDocs, /does not mediate, arbitrate, investigate or decide disputes/);
});

test("the site states that deals and payments are direct", () => {
  const copy = HOME_COPY.find(([path]) => path.endsWith("en/footer.mjs"))[1];
  assert.match(copy, /All arrangements and payments happen directly between the client and the builder/);

  const footer = HOME_COPY.find(([path]) => path.endsWith("SiteFooter.jsx"))[1];
  assert.match(footer, /footer\.disclaimer/);

  const ruFooter = RU_HOME_COPY.find(([path]) => path.endsWith("ru/footer.mjs"))[1];
  assert.match(ruFooter, /происходят напрямую между клиентом и билдером/);
});

test("the landing page makes no payment, protection or vetting claim", () => {
  const forbidden = [
    /protected payments?/i,
    /payment protection/i,
    /secure(?:ly)? pay/i,
    /pay nothing extra/i,
    /commission/i,
    /\bfees?\b/i,
    /\bbids?\b/i,
    /verified (?:review|builder|order)/i,
    /we (?:vet|verify|screen|check) /i,
    /guaranteed/i,
    /we guarantee/i,
    /\$\d/
  ];
  for (const [path, source] of HOME_COPY) {
    for (const pattern of forbidden) {
      assert.doesNotMatch(source, pattern, `${path} must not claim ${pattern}`);
    }
  }
});

test("the landing page denies the things BuildEx does not do", () => {
  const all = HOME_COPY.map(([, source]) => source).join("\n");
  assert.match(all, /BuildEx is not involved in them/);
  assert.match(all, /does not hold or handle money/);
  assert.match(all, /does not vet, verify or guarantee anyone/);

  const ru = RU_HOME_COPY.map(([, source]) => source).join("\n");
  assert.match(ru, /BuildEx в них не участвует/);
  assert.match(ru, /не принимает и не хранит деньги/);
  assert.match(ru, /не проверяет, не подтверждает и не гарантирует никого/);
});

test("the Russian landing copy makes no payment, protection or vetting claim", () => {
  const forbidden = [
    /защищ[её]нн\S* (?:оплат|плат[её]ж|сделк)/i,
    /гарантируем/i,
    /комисси/i,
    /мы (?:проверяем|верифицируем)/i,
    /проверенн\S* (?:билдер|отзыв|заказ)/i,
    /\$\d/
  ];
  for (const [path, source] of RU_HOME_COPY) {
    for (const pattern of forbidden) {
      assert.doesNotMatch(source, pattern, `${path} must not claim ${pattern}`);
    }
  }
});

test("account creation records versioned consent shown at the point of sign-in", () => {
  assert.doesNotMatch(auth, /type="checkbox"/);
  assert.match(auth, /auth\.consent/);
  assert.match(authCopy, /By continuing you confirm you are at least 13/);
  assert.match(auth, /\/legal\/terms\//);
  assert.match(auth, /\/legal\/privacy\//);
  assert.match(auth, /stageAccountAcceptance/);
  assert.match(legalApi, /record_legal_acceptance/);
});
