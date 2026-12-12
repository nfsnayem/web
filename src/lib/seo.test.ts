import test from 'node:test';
import assert from 'node:assert/strict';
import { FAQ_ITEMS } from './faq-data';
import { buildFaqPageSchema, buildLegalServiceSchema, getSiteUrl } from './seo';

test('getSiteUrl handles valid URLs, placeholders, and empty/null safely', () => {
  assert.equal(getSiteUrl('https://legaldocs.bd/').origin, 'https://legaldocs.bd');
  assert.equal(getSiteUrl('MY_APP_URL').origin, 'https://legaldocs.bd');
  assert.equal(getSiteUrl('').origin, 'https://legaldocs.bd');
  assert.equal(getSiteUrl(null).origin, 'https://legaldocs.bd');
});

test('buildLegalServiceSchema outputs ProfessionalService and LegalService for Bangladesh', () => {
  const schema = buildLegalServiceSchema('https://legaldocs.bd/');
  assert.deepEqual(schema['@type'], ['ProfessionalService', 'LegalService']);
  assert.equal(schema.areaServed.name, 'Bangladesh');
  assert.ok(schema.serviceType.includes('Certified Document Translation'));
  assert.ok(schema.serviceType.includes('Notary Public Attestation'));
  assert.ok(schema.serviceType.includes('MoFA e-Apostille Assistance'));
  assert.equal(schema.hasOfferCatalog.itemListElement.length, 2);
});

test('buildFaqPageSchema maps all FAQ_ITEMS into schema.org Question entries', () => {
  const faqSchema = buildFaqPageSchema(FAQ_ITEMS);
  assert.equal(faqSchema['@type'], 'FAQPage');
  assert.equal(faqSchema.mainEntity.length, FAQ_ITEMS.length);
  assert.equal(faqSchema.mainEntity[0]['@type'], 'Question');
  assert.equal(faqSchema.mainEntity[0].name, FAQ_ITEMS[0].question);
  assert.equal(faqSchema.mainEntity[0].acceptedAnswer.text, FAQ_ITEMS[0].answer);
  const pricingFaq = FAQ_ITEMS.find((item) => item.question.includes('cost in BDT'));
  assert.ok(pricingFaq?.answer.includes('৳650'));
  assert.ok(pricingFaq?.answer.includes('৳250'));
  assert.ok(!pricingFaq?.answer.includes('৳500'));
});
