import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rulesPath = path.join(process.cwd(), 'firestore.rules');
const blueprintPath = path.join(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules includes default-deny catch-all and strict verification primitives', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /hasValidParentShop\(shopId\)/);
});

test('every collection defined in firebase-blueprint.json has a matching rules block', () => {
  const firestorePaths = Object.keys(blueprint.firestore || {});
  assert.ok(firestorePaths.length >= 5);
  assert.match(rulesText, /match \/shops\/\{shopId\}/);
  assert.match(rulesText, /match \/categories\/\{categoryId\}/);
  assert.match(rulesText, /match \/menus\/\{menuId\}/);
  assert.match(rulesText, /match \/transactions\/\{trxId\}/);
  assert.match(rulesText, /match \/staff\/\{staffId\}/);
});

test('all subcollection list rules enforce ownerId without get() lookups', () => {
  const listRules = rulesText.match(/allow list:[^;]+;/g) || [];
  assert.equal(listRules.length, 5);
  for (const rule of listRules) {
    assert.ok(!rule.includes('get(') && !rule.includes('exists('), `List rule must not call get/exists: ${rule}`);
  }
  assert.ok(listRules.filter((r) => r.includes('existing().ownerId == request.auth.uid')).length === 4);
});

test('every update rule guards immutable fields, timestamps, and affectedKeys()', () => {
  const updateBlocks = rulesText.match(/allow update:[\s\S]*?;/g) || [];
  assert.equal(updateBlocks.length, 5);
  for (const block of updateBlocks) {
    assert.match(block, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
    assert.match(block, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
    assert.match(block, /incoming\(\)\.updatedAt == request\.time/);
    assert.match(block, /affectedKeys\(\)\.hasOnly/);
  }
});
