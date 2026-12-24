import assert from "node:assert/strict";
import fs from "node:fs";
import { configure, t, tamilName, tamilShop } from "../public/i18n.js";
assert.equal(tamilName("kumar"), "குமார்");
assert.equal(t("Good evening, " + tamilName("KUMAR")), "வணக்கம், குமார்");
assert.equal(tamilName("Jai Aakash"), "ஜெய் ஆகாஷ்");
assert.equal(tamilName("R. சிவா-Manikumar"), "ஆர். சிவா-மணிகுமார்");
assert.equal(tamilName("West"), "வெஸ்ட்");
assert.doesNotMatch(tamilName("Zéfira O'Connor"), /\p{Script=Latin}/u);
import { core } from "../public/catalog.js";
const read = (name) =>
  JSON.parse(
    fs.readFileSync(new URL("../public/" + name + ".json", import.meta.url)),
  );
const { areas, shops } = read("places"),
  directory = read("directory");
configure(areas, directory);
for (const [en, ta] of [
  [
    "8:23 am · Tambaram. Explore the places around you.",
    "காலை 8:23 · தாம்பரம். உங்களைச் சுற்றியுள்ள இடங்களை ஆராயுங்கள்.",
  ],
  ["Breakfast at Zaitoon", "ஜைத்தூனில் காலை உணவு"],
  ["Sample offer · Tambaram", "மாதிரி சலுகை · தாம்பரம்"],
  ["3.4 km away, show me", "3.4 கி.மீ தொலைவில், காட்டு"],
  ["15% off at Zaitoon", "ஜைத்தூனில் 15% தள்ளுபடி"],
])
  assert.equal(t(en), ta);
for (const [name] of areas) assert.doesNotMatch(t(name), /[a-z]/i, name);
for (const [, , , , , hours] of shops)
  if (hours) assert.doesNotMatch(t(hours), /[a-z]/i, hours);
for (const [, name, , info] of directory)
  if (info) assert.match(t(info), /[\u0b80-\u0bff]/, name);
for (const { title, short, terms } of core)
  for (const value of [title, short, terms])
    assert.match(t(value), /[\u0b80-\u0bff]/, value);
console.log(
  "Tamil templates, areas, opening hours and benefit descriptions passed",
);

for (const [name] of shops)
  assert.doesNotMatch(tamilShop(name), /[a-z]/i, name);
assert.equal(tamilShop("Adyar Ananda Bhavan"), "அடையார் ஆனந்த பவன்");
assert.equal(tamilShop("Saravana store"), "சரவணா ஸ்டோர்");
assert.equal(tamilShop("iTea"), "ஐ டீ");
assert.equal(t("More"), "மேலும்");
assert.equal(tamilShop("More"), "மோர்");
