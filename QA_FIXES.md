# QA regression fixes

Implemented the 14 reported failures and the follow-up setup and chat changes.

- Shared Ask routes generate answers using the current wallet, reuse live offer and benefit links, and save actual answer records.
- Mobile card headings and removal dialog names use the selected card.
- No-location clears the saved area and map position, hides radius controls, and shows a location prompt in Nearby. Settings includes the same choice.
- Re-entering setup restores an explicitly selected area. Completion is recorded per browser profile and sent to Supabase user metadata for signed-in users. Manual setup remains available.
- Answer feedback records the response key, question and answer, with answer-specific reasons.
- Card-match filter naming, Search focus restoration, Tamil setup title and singular lounge wording are corrected.
- Cashback retrieval searches across wallet benefits. Query normalization supports benefit synonyms and conservative spelling correction, including the reported grocery/cashback typo. This is a bounded intent and synonym matcher, with no guarantee of understanding arbitrary paraphrases.

## Verification

Passed Chromium checks in tests/qa_regressions.py and tests/qa_benefit_queries.py, responsive setup checks in tests/onboarding.py, and benefit calculation checks in tests/benefits.mjs. Expanded tests/auth.py passed first-time and returning guest, email and Google flows using the actual SDK with local provider responses. These tests do not send live email or prove production OAuth delivery.

The full 115-case workbook has not been recertified. Cross-browser testing, assistive-technology speech, physical mobile keyboard behavior and real provider delivery remain unverified. Removed Cover and voice features were not reinstated.

## Follow-up profile, spelling and radius fixes

Authenticated profiles now use `perkpath_user_${user.id}`, migrating the previous local key. Supabase user metadata stores the profile under `perkpath_profile`, including cards, preferences, saved items, Activity, and setup/tour completion. Startup reads fresh user metadata and selects the newer local/cloud record. Writes are debounced, scoped to the current user, and flushed before sign-out. Cloud failures retain the local copy and display an error. Tour completion is saved when finished or explicitly skipped.

Query normalization now supports edit-distance matching, consonant skeletons, phonetic aliases, repeated-letter normalization, and vocabulary from card benefits and merchants. It preserves the original question for display and language detection. Radius controls are hidden unless manual area or live location is selected.

Added profile isolation, cloud restoration and fuzzy matching checks in `tests/profile-query.mjs`. Authentication fixture tests remove local profile storage before repeat login to verify remote restoration and confirm that the completed tour stays dismissed. These use local provider fixtures, not live Supabase account modifications.

## Delete profile and restart setup

Delete account now clears the active guest or authenticated Perkpath profile, including remote profile metadata and legacy local completion keys. Older cloud writes finish before remote clearing. Deletion signs out without running normal sign-out persistence, which previously recreated the deleted profile. The next guest, email or Google entry starts preferences and then the app tour. Normal sign-out continues to preserve profile data. Google identity itself is retained.

## Conversational merchant replies

Zaitoon and A2B queries now lead with the wallet-matched discount, an ₹800 example calculated through the existing benefit calculator, natural dine-in and time restrictions, and three follow-up actions. English, Tamil and Tanglish use separate conversational wording. Sample benefits stay identified as samples. An empty or unmatched wallet receives a friendly explanation without a promised discount. Branch results use current location preferences, and missing location results prompt the user to choose an area.

Query normalization includes tested merchant misspellings and Tamil/Tanglish spellings. Tests in `tests/merchant_chat.py` cover Zaitoon/A2B replies, example totals, languages, typo handling, calculation and nearest-branch actions, and empty wallets. Fuzzy matching is bounded and can still need clarification for unfamiliar spellings.

The broader legacy conversation test reaches and passes the new merchant/calculator flow, then fails while looking for a “Forex charges” chip after selecting IDFC FIRST WOW. That broader menu expectation remains unresolved. The dedicated merchant tests pass.

## Friendly wording across benefit categories

A shared `friendlyBenefit` generator now explains every listed benefit category using the current wallet and existing calculation rules. It covers equal-priced two-for-one movie examples, instant discounts, later cashback and reward points without conflating them. Benefit terms are retained and responses end with a relevant question and existing quick actions. Missing matches use friendly clarification. The exact misspelled movie query and movie/book/fuel/forex/merchant/Tamil/Tanglish cases pass in `tests/friendly_answers.py`. Responses remain grounded in the available catalogue, so unfamiliar merchants or unsupported questions can still require clarification.
