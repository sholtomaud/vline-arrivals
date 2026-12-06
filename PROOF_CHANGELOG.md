# Proof Attestation Changelog

Append-only cryptographic proof ledger. Each entry chains its `attestationSha256` to the previous entry so editing or removing historical proof records breaks the chain.

## 2026-12-04T07:09:43Z — `uncommitted` (PASS)

- **Commit:** `uncommitted`
- **Timestamp:** `2026-12-04T07:09:43Z`
- **Proof Lock Root SHA-256:** `955b2bf9c632b9d2039529e14b887fe8242972621d06b16ae0f370e8038c3bb5`
- **Verdict:** `PASS`
- **Summary:** Initial seal: app unit tests, scraper tests, e2e tests and CI harness
- **Previous Attestation:** `0000000000000000000000000000000000000000000000000000000000000000`
- **Attestation SHA-256:** `3f4dd4c200b79aad45ea85f75c12b911e136a6aa0eb200d07ab9405886ee82e3`

## 2026-12-04T07:17:41Z — `de12806` (PASS)

- **Commit:** `de12806`
- **Timestamp:** `2026-12-04T07:17:41Z`
- **Proof Lock Root SHA-256:** `f2248efeca4ceb4040fe1e75b7b8e5f1248976df33cac0c42833c090bb7016e6`
- **Verdict:** `PASS`
- **Summary:** PWA: build script now writes the service worker precache list (package.json#scripts), new e2e/pwa.spec.js for offline use, install shortcut and icons. No existing test weakened.
- **Previous Attestation:** `3f4dd4c200b79aad45ea85f75c12b911e136a6aa0eb200d07ab9405886ee82e3`
- **Attestation SHA-256:** `3079bb64ae92d98d7102a96201b36d5a8b502fea85f23acb491a863d6e226670`

## 2026-12-04T07:24:56Z — `ba63616` (PASS)

- **Commit:** `ba63616`
- **Timestamp:** `2026-12-04T07:24:56Z`
- **Proof Lock Root SHA-256:** `1fcebfd23367f575f77fb6cd6215385096d21a0713ab10cddbb6e41b6895b898`
- **Verdict:** `PASS`
- **Summary:** Parser v2 from the first real scrape: side-by-side day blocks, column day codes, date ranges; ETA: per-service days, temporary timetables win when they cover the trip, one change (train + replacement coach). Fixture JSON regenerated for per-service days and the new temporary fixture sealed; tests only added to existing files (eta-service.test.ts, test_parse.py, app.spec.js), none removed or loosened.
- **Previous Attestation:** `3079bb64ae92d98d7102a96201b36d5a8b502fea85f23acb491a863d6e226670`
- **Attestation SHA-256:** `18659e7025a044e4bac2b6cd1d9b02925f43c13ce79b1c42c1134f21fead6a05`

## 2026-12-04T07:29:27Z — `a4cc0fa` (PASS)

- **Commit:** `a4cc0fa`
- **Timestamp:** `2026-12-04T07:29:27Z`
- **Proof Lock Root SHA-256:** `c50267bc50bf97a6de6422b5bf50506091583fb9673030659fc505a5965ef635`
- **Verdict:** `PASS`
- **Summary:** Parser v3: timetables without a TRAIN/COACH row take their columns from the Service Information row (Deer Park via Ardeer). New fixture builder and test added; existing tests unchanged apart from new imports and an added test class.
- **Previous Attestation:** `18659e7025a044e4bac2b6cd1d9b02925f43c13ce79b1c42c1134f21fead6a05`
- **Attestation SHA-256:** `c2a6f1352a2294a18ce2fa4787338f5deb972282a016e4ffaa67f2b3eaba9354`

## 2026-12-04T07:37:44Z — `7871bb9` (PASS)

- **Commit:** `7871bb9`
- **Timestamp:** `2026-12-04T07:37:44Z`
- **Proof Lock Root SHA-256:** `0edc9a0b9033cfdc09f20349a1219626bd399d2c0d9a19abc81b98b445bb1746`
- **Verdict:** `PASS`
- **Summary:** Share my ETA: new tests share-service.test.ts and e2e/share.spec.js added to the seal; no existing test or harness file changed.
- **Previous Attestation:** `c2a6f1352a2294a18ce2fa4787338f5deb972282a016e4ffaa67f2b3eaba9354`
- **Attestation SHA-256:** `51a5e866a95ec6565a0a03630daee87bea82d6b579bb80a77ec672fe270d41c9`

## 2026-12-04T08:11:47Z — `8021cc7` (PASS)

- **Commit:** `8021cc7`
- **Timestamp:** `2026-12-04T08:11:47Z`
- **Proof Lock Root SHA-256:** `18e02dcf43a5cde14cc816a20e4459103fdc38ed079ba6670780820988696d93`
- **Verdict:** `PASS`
- **Summary:** GTFS as the timetable source (#8, fixes #6): new tests test_gtfs.py, make_gtfs.py, gtfs-sources.test.ts and fixture gtfs-fixture.json added to the seal; no existing test or harness file changed.
- **Previous Attestation:** `51a5e866a95ec6565a0a03630daee87bea82d6b579bb80a77ec672fe270d41c9`
- **Attestation SHA-256:** `9a93fdc04003ed4f21447907d07d5571e02c972163c29e7af26f26fe1b9bcab1`

## 2026-12-04T08:18:16Z — `eba4dbc` (PASS)

- **Commit:** `eba4dbc`
- **Timestamp:** `2026-12-04T08:18:16Z`
- **Proof Lock Root SHA-256:** `e51f5b6d4b4ff42855796377a77792342dfa772710b66ab89329d2e7b804abaf`
- **Verdict:** `PASS`
- **Summary:** Journey search across routes with any number of changes (connection scan); address-named coach stops take their town name. New test file changes.test.ts; tests added to this PR's own new files (gtfs-sources.test.ts, test_gtfs.py). No test that exists on main changed.
- **Previous Attestation:** `9a93fdc04003ed4f21447907d07d5571e02c972163c29e7af26f26fe1b9bcab1`
- **Attestation SHA-256:** `d2f809af61b70359601e8d30dba16ba95f33a1d2b115682a34562f6d90c0e2f8`

## 2026-12-04T08:22:52Z — `2e13243` (PASS)

- **Commit:** `2e13243`
- **Timestamp:** `2026-12-04T08:22:52Z`
- **Proof Lock Root SHA-256:** `66a3c24140025c20a7ec9d14350023bbf8e781ccb2666fa0338dd0817067b273`
- **Verdict:** `PASS`
- **Summary:** Coach stops named by their town (GTFS 'Street/Cross Street (Town)'); more name cases in this PR's new test_gtfs.py and fixture make_gtfs.py. No test that exists on main changed.
- **Previous Attestation:** `d2f809af61b70359601e8d30dba16ba95f33a1d2b115682a34562f6d90c0e2f8`
- **Attestation SHA-256:** `395c5a38e591901f322427d4b788671f878d56843c7c6b10a9d3b691617590dd`

## 2026-12-04T08:27:28Z — `61d8f58` (PASS)

- **Commit:** `61d8f58`
- **Timestamp:** `2026-12-04T08:27:28Z`
- **Proof Lock Root SHA-256:** `f70a2c5109ad3a1227da16a23ee4cb8838a95fa49a1c31873c58751bea30a554`
- **Verdict:** `PASS`
- **Summary:** Address-only GTFS stop names lose the house number; report names each change's route. Cases added to this PR's new test_gtfs.py. No test that exists on main changed.
- **Previous Attestation:** `395c5a38e591901f322427d4b788671f878d56843c7c6b10a9d3b691617590dd`
- **Attestation SHA-256:** `5e5b6f285e1dc7fd20f2579318b2ec87cfdd92393f083f2df0f91ea9ddfe77c4`

## 2026-12-04T08:39:21Z — `17b771b` (PASS)

- **Commit:** `17b771b`
- **Timestamp:** `2026-12-04T08:39:21Z`
- **Proof Lock Root SHA-256:** `0677f0f52bc9679a452e579df0b6bcdde9406bf67eed25a7cb350e7f639e454f`
- **Verdict:** `PASS`
- **Summary:** GTFS stops whose name doesn't say where they are take the nearest named place; tests added to this PR's new test_gtfs.py, make_gtfs.py, gtfs-sources.test.ts and gtfs-fixture.json. No test that exists on main changed.
- **Previous Attestation:** `5e5b6f285e1dc7fd20f2579318b2ec87cfdd92393f083f2df0f91ea9ddfe77c4`
- **Attestation SHA-256:** `8706eabbe84cd9ec14f7621353f5b91650c17014c7008db6660466e7857c01fb`

## 2026-12-04T08:41:24Z — `53b93f8` (PASS)

- **Commit:** `53b93f8`
- **Timestamp:** `2026-12-04T08:41:24Z`
- **Proof Lock Root SHA-256:** `8fc79e7e7772946acbefba14bd2e66dadb00479ff640166ea0ff63cf484167df`
- **Verdict:** `PASS`
- **Summary:** The scraper keeps publishing GTFS when V/Line's site fails; test added to this PR's new test_gtfs.py. No test that exists on main changed.
- **Previous Attestation:** `8706eabbe84cd9ec14f7621353f5b91650c17014c7008db6660466e7857c01fb`
- **Attestation SHA-256:** `871047ef1c484d930f78db1901a9b04c274bd44c6dc48fb3e8a4d4a08969af24`

## 2026-12-04T08:46:55Z — `68b78c6` (PASS)

- **Commit:** `68b78c6`
- **Timestamp:** `2026-12-04T08:46:55Z`
- **Proof Lock Root SHA-256:** `49b4cd7dfa9b646f5d1f0fdb71ef9f3fa88ac8df8791b8fc3484208bc86c99e9`
- **Verdict:** `PASS`
- **Summary:** One stop name means one place: same-named GTFS stops in different places get a town qualifier; this PR's new test_gtfs.py and gtfs-fixture.json updated. No test that exists on main changed.
- **Previous Attestation:** `871047ef1c484d930f78db1901a9b04c274bd44c6dc48fb3e8a4d4a08969af24`
- **Attestation SHA-256:** `83b44385819c8a92f5e758a7cd2c463839176e8d90821cace5f0a859110b1cef`

## 2026-12-04T08:56:27Z — `d54fd89` (PASS)

- **Commit:** `d54fd89`
- **Timestamp:** `2026-12-04T08:56:27Z`
- **Proof Lock Root SHA-256:** `207f42a7312a8f846be11e1b3767b6845ba1abb90abac5438709c643aa0f947d`
- **Verdict:** `PASS`
- **Summary:** Phones skip unused PDFs when GTFS data exists; new e2e/gtfs.spec.js added to the seal. No test that exists on main changed.
- **Previous Attestation:** `83b44385819c8a92f5e758a7cd2c463839176e8d90821cace5f0a859110b1cef`
- **Attestation SHA-256:** `b6d60eb381147dd5042354161531b641f7b1f67d23dc9629831c20b83d5b579b`

## 2026-12-04T10:52:53Z — `b57e186` (PASS)

- **Commit:** `b57e186`
- **Timestamp:** `2026-12-04T10:52:53Z`
- **Proof Lock Root SHA-256:** `965e6952e1bdd59fb6cb967f2198fc33eb8700afae60891ecd39b3478537b4ba`
- **Verdict:** `PASS`
- **Summary:** Text Mum: ETA (#9): new tests text-message.test.ts and e2e/text.spec.js added to the seal; no existing test or harness file changed.
- **Previous Attestation:** `b6d60eb381147dd5042354161531b641f7b1f67d23dc9629831c20b83d5b579b`
- **Attestation SHA-256:** `a2268a6f2bfd963affa0c3757fe09d885448095faa2e9fdc6321ea546174c3be`

## 2026-12-05T06:19:16Z — `085c2a8` (PASS)

- **Commit:** `085c2a8`
- **Timestamp:** `2026-12-05T06:19:16Z`
- **Proof Lock Root SHA-256:** `99fe231300897b2ca36e4084dc99f60ee6edc4b59ed46fb593322d387a382a30`
- **Verdict:** `PASS`
- **Summary:** Redesign (#11). Browser tests app/gtfs/pwa/share/text.spec.js rewritten for the new layout with the same scenarios and expected times (pickers are comboboxes; 'Actually on the' chips became tappable departures and 'I'm on the HH:MM'; name/contact/link moved to Settings; sending is text-only by default, the link test now turns the setting on; wording 'on this phone'). New tests: a11y.spec.js (axe, every state, light and dark), station-groups.test.ts, a text test for 'On the 17:58'. Harness: scraper/requirements-dev.txt re-sealed after Dependabot's reportlab 5.1.2 bump (#2) merged without a seal.
- **Previous Attestation:** `a2268a6f2bfd963affa0c3757fe09d885448095faa2e9fdc6321ea546174c3be`
- **Attestation SHA-256:** `d9f585ae6c009812460b3dfe2d8b84d034e22b7965fa7b4d44f915cbe882a9af`

## 2026-12-05T06:32:08Z — `6494daa` (PASS)

- **Commit:** `6494daa`
- **Timestamp:** `2026-12-05T06:32:08Z`
- **Proof Lock Root SHA-256:** `4432e0eed78b33ff1c5940b9cb1a3501dac05ce0669879d7f95d9af956ad414a`
- **Verdict:** `PASS`
- **Summary:** On the train (#13): new tests tracker.test.ts, e2e/onboard.spec.js, scraper/tests/test_gtfs_onboard.py and fixture builder make_gtfs_onboard.py (+ gtfs-onboard-fixture.json) added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `d9f585ae6c009812460b3dfe2d8b84d034e22b7965fa7b4d44f915cbe882a9af`
- **Attestation SHA-256:** `175a94410bb0c28d9837dcaec76515f7a8e9905d06358821a5e3f0c8ee1c96dc`

## 2026-12-05T07:24:26Z — `d2ce04f` (PASS)

- **Commit:** `d2ce04f`
- **Timestamp:** `2026-12-05T07:24:26Z`
- **Proof Lock Root SHA-256:** `1332a5628925a2dd5f9a96fa8465fcef237f8acff4f30738e14756c34359540f`
- **Verdict:** `PASS`
- **Summary:** Planning (#16): new tests commute.test.ts, pickup.test.ts and e2e/planning.spec.js added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `175a94410bb0c28d9837dcaec76515f7a8e9905d06358821a5e3f0c8ee1c96dc`
- **Attestation SHA-256:** `5f3ac84410d230360b06f0c082db3143c5984ef2b89c87892acbdf22cba0132e`

## 2026-12-05T07:33:30Z — `c2f63da` (PASS)

- **Commit:** `c2f63da`
- **Timestamp:** `2026-12-05T07:33:30Z`
- **Proof Lock Root SHA-256:** `ac4c0a26fb9e01c73cad2152092a0086cedef6028a8527b32017dc95e4be47cb`
- **Verdict:** `PASS`
- **Summary:** Pick-up message (#16, review): pickup.test.ts and e2e/planning.spec.js, both new in this PR, now expect the politer 'Hi Mum, please pick me up at …'; one test added for no contact name. Nothing from main changed.
- **Previous Attestation:** `5f3ac84410d230360b06f0c082db3143c5984ef2b89c87892acbdf22cba0132e`
- **Attestation SHA-256:** `31e1e1e7e2132635d433796b62c45a07971b77c2d412d4b94e5566f170f30cc1`

## 2026-12-05T07:42:11Z — `09d2697` (PASS)

- **Commit:** `09d2697`
- **Timestamp:** `2026-12-05T07:42:11Z`
- **Proof Lock Root SHA-256:** `c15b3ca483b58771bba744d99781eaa07c96e77ada016cd907ebd49736d60389`
- **Verdict:** `PASS`
- **Summary:** Board (#18): new tests favourites.test.ts, track.test.ts, e2e/board.spec.js and e2e/gps-board.spec.js added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `31e1e1e7e2132635d433796b62c45a07971b77c2d412d4b94e5566f170f30cc1`
- **Attestation SHA-256:** `5b3c07e45cf8e51f8b07916bbc7b6c3f6e09e8249eb162cf1e1b8904953c8d8d`

## 2026-12-05T12:20:04Z — `f510bca` (PASS)

- **Commit:** `f510bca`
- **Timestamp:** `2026-12-05T12:20:04Z`
- **Proof Lock Root SHA-256:** `c163b289d03a0cf8a152e1da00189ed588a1f44cc9f29a076197966c27423e34`
- **Verdict:** `PASS`
- **Summary:** Board labels (#21): new e2e/labels.spec.js added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `5b3c07e45cf8e51f8b07916bbc7b6c3f6e09e8249eb162cf1e1b8904953c8d8d`
- **Attestation SHA-256:** `bf02986a0a8d5984255258758cfbd350b227421efebd7a92a286ae58017a0275`

## 2026-12-05T19:58:13Z — `8481782` (PASS)

- **Commit:** `8481782`
- **Timestamp:** `2026-12-05T19:58:13Z`
- **Proof Lock Root SHA-256:** `146e552ac88b75e7e3ae8ed609a600be302c8d81ee97337647d67bbc0442f9aa`
- **Verdict:** `PASS`
- **Summary:** Share and timetable (#23): new tests planned-message.test.ts and e2e/share-planned.spec.js. CHANGED sealed test e2e/planning.spec.js: 'the whole day scrolls, opening at now' is replaced by 'the whole day in the page, from now; earlier services a tap away', because the maintainer asked to drop the timetable's scrolling box. Needs allow-test-change.
- **Previous Attestation:** `bf02986a0a8d5984255258758cfbd350b227421efebd7a92a286ae58017a0275`
- **Attestation SHA-256:** `eca13873eca39c7f59d0aeba8c4fd18f9ba54ee8179ce336efe2760f21086c40`

## 2026-12-05T20:21:00Z — `c1eb9c8` (PASS)

- **Commit:** `c1eb9c8`
- **Timestamp:** `2026-12-05T20:21:00Z`
- **Proof Lock Root SHA-256:** `f51b6da5440534f7fb164c6d36639de61fae38430c6935010ce7cf6421338c15`
- **Verdict:** `PASS`
- **Summary:** Metro (#25): new tests metro.test.ts, e2e/metro.spec.js, scraper/tests/test_gtfs_metro.py and fixture make_gtfs_metro.py added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `eca13873eca39c7f59d0aeba8c4fd18f9ba54ee8179ce336efe2760f21086c40`
- **Attestation SHA-256:** `5c8abc286ea69bfeb4b7c41d6325e7885af592b94d12641a8866a66d873de845`

## 2026-12-05T20:32:52Z — `9f90019` (PASS)

- **Commit:** `9f90019`
- **Timestamp:** `2026-12-05T20:32:52Z`
- **Proof Lock Root SHA-256:** `fe784ccfb3bb203afdf82f9b20de14f018ba321e3f3bffd6cc15eef07f0c627d`
- **Verdict:** `PASS`
- **Summary:** Metro (#25, after the live check): metro.test.ts and e2e/metro.spec.js (both new in this PR) extended for per-line downloads and the change rule. No test from main changed.
- **Previous Attestation:** `5c8abc286ea69bfeb4b7c41d6325e7885af592b94d12641a8866a66d873de845`
- **Attestation SHA-256:** `507b4beb10c22f57f3ef63f3ad3a66c7edf66c476f1c8b98ef07a39638acbc91`

## 2026-12-05T20:48:10Z — `3ff0ea7` (PASS)

- **Commit:** `3ff0ea7`
- **Timestamp:** `2026-12-05T20:48:10Z`
- **Proof Lock Root SHA-256:** `58b67350b2c1783719be5beb48ea2b6deeff88da19a5dbcf5880fd0bd753e814`
- **Verdict:** `PASS`
- **Summary:** Restores the sealed fixtures ballarat-fixture.json and ballarat-temporary-fixture.json (and the two GTFS fixtures) byte for byte from main: a formatter had rewritten them by mistake. No test or harness content changed.
- **Previous Attestation:** `507b4beb10c22f57f3ef63f3ad3a66c7edf66c476f1c8b98ef07a39638acbc91`
- **Attestation SHA-256:** `3d7f1447a1c13db3cf1222c955bb8c56787c654c97346b0ccaecdac75285841e`

## 2026-12-05T20:48:37Z — `dafbfbf` (PASS)

- **Commit:** `dafbfbf`
- **Timestamp:** `2026-12-05T20:48:37Z`
- **Proof Lock Root SHA-256:** `cab4f4249cdea8f2b604ff830d7b051770ca7cbc51b2d8e625e310cdbff86245`
- **Verdict:** `PASS`
- **Summary:** Regions (#28), merged with #29's fixture fix: new tests regions.test.ts, e2e/regions.spec.js, scraper/tests/test_regions.py and fixture make_gtfs_flat.py added to the seal. No existing test or harness file changed; fixtures as on main.
- **Previous Attestation:** `3d7f1447a1c13db3cf1222c955bb8c56787c654c97346b0ccaecdac75285841e`
- **Attestation SHA-256:** `5017e9d120e15ddc7983aefd5528a79ad7547d687798fe1623c3f2533cd03a44`

## 2026-12-05T20:49:52Z — `57ad952` (PASS)

- **Commit:** `57ad952`
- **Timestamp:** `2026-12-05T20:49:52Z`
- **Proof Lock Root SHA-256:** `e237cd1dbc058004b7d489fa11eb3ad47dd0ccc60dd2d0dff87822cea5ee2149`
- **Verdict:** `PASS`
- **Summary:** Regions (#28, after the live check): test_regions.py (new in this PR) gains padded-CSV and three-week-window tests. No test from main changed.
- **Previous Attestation:** `5017e9d120e15ddc7983aefd5528a79ad7547d687798fe1623c3f2533cd03a44`
- **Attestation SHA-256:** `a60973fb8276d8a9a7b10edcb1d9af0faa9e1b0468b00a21760109bdc859c133`

## 2026-12-05T20:57:12Z — `f8b39c0` (PASS)

- **Commit:** `f8b39c0`
- **Timestamp:** `2026-12-05T20:57:12Z`
- **Proof Lock Root SHA-256:** `df42026d6f41dc4e9824b43b9e7a12933e66d1569c0c277873ae55515ee1dffb`
- **Verdict:** `PASS`
- **Summary:** Regions (#28): test_regions.py (new in this PR) gains Perth's regional stop names from the live feed. No test from main changed.
- **Previous Attestation:** `a60973fb8276d8a9a7b10edcb1d9af0faa9e1b0468b00a21760109bdc859c133`
- **Attestation SHA-256:** `7f37893ffc903247b48900d4ccde6256323a2373ebb62597e30d34b0618aea5e`

## 2026-12-05T21:00:30Z — `9e9382b` (PASS)

- **Commit:** `9e9382b`
- **Timestamp:** `2026-12-05T21:00:30Z`
- **Proof Lock Root SHA-256:** `864e84af86c605d3f080a1ed2a1f792f0e0ad1c0a79a5fa7f703e9d4528484f8`
- **Verdict:** `PASS`
- **Summary:** Regions (#28): e2e/regions.spec.js (new in this PR) checks the brand name and the Settings examples per region. No test from main changed.
- **Previous Attestation:** `7f37893ffc903247b48900d4ccde6256323a2373ebb62597e30d34b0618aea5e`
- **Attestation SHA-256:** `0e3b80700224aff428327041579ce510797d679a2937f36263a122e9955553ce`

## 2026-12-06T00:28:22Z — `7dbb998` (PASS)

- **Commit:** `7dbb998`
- **Timestamp:** `2026-12-06T00:28:22Z`
- **Proof Lock Root SHA-256:** `4babebba34a5de5667dde4330df0c06f67880880238b01084ebc0d120dbd1803`
- **Verdict:** `PASS`
- **Summary:** Header (#31): new tests works-gently.test.ts and e2e/header.spec.js. CHANGED sealed test e2e/regions.spec.js: the header text is now 'Arrivals' with a region switcher (was 'V/Line Arrivals' / 'Train Arrivals'), as the maintainer asked; it also checks the switcher shows the region. Needs allow-test-change.
- **Previous Attestation:** `0e3b80700224aff428327041579ce510797d679a2937f36263a122e9955553ce`
- **Attestation SHA-256:** `5de87e91b5c519189a44966c110436aa39a79bef4a5bccd18a10f892576417c4`

## 2026-12-06T00:41:07Z — `93d00fc` (PASS)

- **Commit:** `93d00fc`
- **Timestamp:** `2026-12-06T00:41:07Z`
- **Proof Lock Root SHA-256:** `030d2c63273d51afac596190428c4afaebbdfa178e899042b2f1af8e79aa208f`
- **Verdict:** `PASS`
- **Summary:** Screenshot tests (#33): new tests e2e/visual.spec.js and e2e/visual-baselines.spec.js added to the seal (reference images to follow from CI). No existing test or harness file changed.
- **Previous Attestation:** `5de87e91b5c519189a44966c110436aa39a79bef4a5bccd18a10f892576417c4`
- **Attestation SHA-256:** `0b464e5748fd2f704a8bcb5456ac30bbeda36ba2116af4f095e988e6590f09fe`

## 2026-12-06T00:45:21Z — `3777ab4` (PASS)

- **Commit:** `3777ab4`
- **Timestamp:** `2026-12-06T00:45:21Z`
- **Proof Lock Root SHA-256:** `47b3de144ea73cb7a9e66bc2ed809cf0330c807dd2144238e6101dde538d90eb`
- **Verdict:** `PASS`
- **Summary:** Screenshot tests (#33): the seven reference images made by the update-screenshots workflow on GitHub's runner, and their hashes in e2e/visual-baselines.spec.js (new in this PR). Reviewed: the intended screens.
- **Previous Attestation:** `0b464e5748fd2f704a8bcb5456ac30bbeda36ba2116af4f095e988e6590f09fe`
- **Attestation SHA-256:** `e3e4022502ec677c171549c91ac9c179f4f9165966d542c27b6119ffd62a9f4c`

## 2026-12-06T01:31:00Z — `3f6d782` (PASS)

- **Commit:** `3f6d782`
- **Timestamp:** `2026-12-06T01:31:00Z`
- **Proof Lock Root SHA-256:** `095a555ab04b2dfe65ad016e3a61e3b058c56c9fa35a2a382a4cb42aaae79cab`
- **Verdict:** `PASS`
- **Summary:** Link preview (#35), merged with main after #34: e2e/social.spec.js (new in this PR) added to main's seal. No existing test or harness file changed.
- **Previous Attestation:** `e3e4022502ec677c171549c91ac9c179f4f9165966d542c27b6119ffd62a9f4c`
- **Attestation SHA-256:** `96f7b5270bffd706a77bbfa6de26907b92c2b2578bad2a1001e42d3ce879e8f1`

## 2026-12-06T01:36:55Z — `aa70f6d` (PASS)

- **Commit:** `aa70f6d`
- **Timestamp:** `2026-12-06T01:36:55Z`
- **Proof Lock Root SHA-256:** `8988b945fc709a2d69e0d95aff23773316a759b6c61d2e75164d6deb257630ca`
- **Verdict:** `PASS`
- **Summary:** Help and App security (#37), merged with main after #34 and #36: new tests e2e/help-safety.spec.js and scripts/safety-report.test.ts. CHANGED sealed test e2e/header.spec.js: the header's Settings button is now a menu (Settings, Help, App security), as the maintainer asked. Needs allow-test-change.
- **Previous Attestation:** `96f7b5270bffd706a77bbfa6de26907b92c2b2578bad2a1001e42d3ce879e8f1`
- **Attestation SHA-256:** `50f1336d766b3883f8b22d0535b9926010d8ada7dbcd340ba5efeabc7e4a2b50`

## 2026-12-06T01:40:54Z — `d4735e4` (PASS)

- **Commit:** `d4735e4`
- **Timestamp:** `2026-12-06T01:40:54Z`
- **Proof Lock Root SHA-256:** `fe9b8a996711beba114dbf6357a565cf0e4bddfabdfae7bfa0191e23bf2f787c`
- **Verdict:** `PASS`
- **Summary:** Help and App security (#37): the seven screenshot reference images remade by the update-screenshots workflow for the menu button and the footer links, and their hashes in the sealed e2e/visual-baselines.spec.js (needs allow-test-change, already applied). Reviewed: same screens, new header and footer.
- **Previous Attestation:** `50f1336d766b3883f8b22d0535b9926010d8ada7dbcd340ba5efeabc7e4a2b50`
- **Attestation SHA-256:** `b7bb20d6956893e9f0c12988bd1f52fad36c07eac444f78223f7dbbc2d1b25e9`

## 2026-12-06T01:55:45Z — `8bda41b` (PASS)

- **Commit:** `8bda41b`
- **Timestamp:** `2026-12-06T01:55:45Z`
- **Proof Lock Root SHA-256:** `cdb92f2005706c1f1017c1977d4d5baa24eb01e6c5deec9957b2dda29ab6d4db`
- **Verdict:** `PASS`
- **Summary:** Welcome (#39): new test e2e/welcome.spec.js. CHANGED sealed test e2e/visual.spec.js: its settings now say the network was chosen (regionConfirmed), so the board screenshots show a returning user rather than the new first-open welcome card; the images are unchanged. Needs allow-test-change.
- **Previous Attestation:** `b7bb20d6956893e9f0c12988bd1f52fad36c07eac444f78223f7dbbc2d1b25e9`
- **Attestation SHA-256:** `8ada2595402e76f5469398c38c6625bb762ce2c277730e589fb983db5707c746`

## 2026-12-06T03:06:38Z — `31b546f` (PASS)

- **Commit:** `31b546f`
- **Timestamp:** `2026-12-06T03:06:38Z`
- **Proof Lock Root SHA-256:** `fdd84fb5033762c91a4f6b87544063bfe1b99c543b4a80287c76b871cca9588f`
- **Verdict:** `PASS`
- **Summary:** Countries (#41): new tests countries.test.ts and e2e/countries.spec.js. CHANGED sealed test e2e/header.spec.js: the header pill reads 'Vic, AU' / 'SE Qld, AU' instead of 'Victoria' / 'SE Queensland', as the maintainer asked. Needs allow-test-change.
- **Previous Attestation:** `8ada2595402e76f5469398c38c6625bb762ce2c277730e589fb983db5707c746`
- **Attestation SHA-256:** `f770bfb3a4d030c263ef83b15c0c5553dfb9c601d091e293f60887d9a84bc6fb`

## 2026-12-06T03:11:04Z — `c53032e` (PASS)

- **Commit:** `c53032e`
- **Timestamp:** `2026-12-06T03:11:04Z`
- **Proof Lock Root SHA-256:** `7d089c0860b046a78eb654aa35453dfbb0730e3c371da79c07a22075c17d4970`
- **Verdict:** `PASS`
- **Summary:** Countries (#41): the seven screenshot reference images remade by the update-screenshots workflow for the new header label, and their hashes in the sealed e2e/visual-baselines.spec.js (needs allow-test-change). Reviewed: only the header pill text differs.
- **Previous Attestation:** `f770bfb3a4d030c263ef83b15c0c5553dfb9c601d091e293f60887d9a84bc6fb`
- **Attestation SHA-256:** `fd1b6cc66f1a03611b41c4f7f6dd76ef2f1b840111019ed27b89385fe0a4d62b`

## 2026-12-06T04:05:13Z — `53bb216` (PASS)

- **Commit:** `53bb216`
- **Timestamp:** `2026-12-06T04:05:13Z`
- **Proof Lock Root SHA-256:** `db9c4f4f753505c5899c3764853916690250b8038a3023cca7d7d6c69b2b48c6`
- **Verdict:** `PASS`
- **Summary:** Multi-mode (#42): new tests multimode.test.ts, e2e/multimode.spec.js and scraper/tests/test_modes.py added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `fd1b6cc66f1a03611b41c4f7f6dd76ef2f1b840111019ed27b89385fe0a4d62b`
- **Attestation SHA-256:** `db30ee122fa7743a1e708ca844218aa31d9ed170afd72fea32563445ad647814`

## 2026-12-06T04:31:37Z — `1d664e4` (PASS)

- **Commit:** `1d664e4`
- **Timestamp:** `2026-12-06T04:31:37Z`
- **Proof Lock Root SHA-256:** `cb394186dd75f55ccfc3b4bb943b9ba25376c16a1d584c23727cfbb70542dcbf`
- **Verdict:** `PASS`
- **Summary:** Region script and evergreen deploy (#48): new test scraper/tests/test_new_region.py added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `db30ee122fa7743a1e708ca844218aa31d9ed170afd72fea32563445ad647814`
- **Attestation SHA-256:** `be3796e619700f4f2519e8d3ab217281bb9aad4839787beffae9c90da2fede3b`

## 2026-12-06T05:02:09Z — `568e3e2` (PASS)

- **Commit:** `568e3e2`
- **Timestamp:** `2026-12-06T05:02:09Z`
- **Proof Lock Root SHA-256:** `05cfc0e457633b7c1161111c85fef4a5eb94e583a641fc7030d2b97a8ab5cd26`
- **Verdict:** `PASS`
- **Summary:** Trams and ferries as packs (#43): new tests e2e/tram.spec.js, scraper/tests/test_gtfs_tram.py (fixture make_gtfs_tram.py) and src/services/pack-choices.test.ts added to the seal. No existing test or harness file changed.
- **Previous Attestation:** `be3796e619700f4f2519e8d3ab217281bb9aad4839787beffae9c90da2fede3b`
- **Attestation SHA-256:** `0650113d9896c364ff72830d4d7a9a6a11a9c75d3afa869408ba82a585059b50`

## 2026-12-06T05:16:16Z — `a07857f` (PASS)

- **Commit:** `a07857f`
- **Timestamp:** `2026-12-06T05:16:16Z`
- **Proof Lock Root SHA-256:** `e2646ea8adbc55465bd5a897d2b4c565b98fdb22b87ab1762f5536ac1ab49957`
- **Verdict:** `PASS`
- **Summary:** Trams and ferries as packs (#43), after the live check: tests for live tram stop names and the two-week tram window added to scraper/tests/test_gtfs_tram.py (new in this PR). No other test changed.
- **Previous Attestation:** `0650113d9896c364ff72830d4d7a9a6a11a9c75d3afa869408ba82a585059b50`
- **Attestation SHA-256:** `d7d1696b7f2e72498d266e64eb5da69f362bc7a9085513a87c10b99789162c28`

## 2026-12-06T07:44:26Z — `cde5e06` (PASS)

- **Commit:** `cde5e06`
- **Timestamp:** `2026-12-06T07:44:26Z`
- **Proof Lock Root SHA-256:** `1916e83cc8ac78476653f227080f14cdc4c06d5881411c9b3f65c74f4cf892f2`
- **Verdict:** `PASS`
- **Summary:** Compact route files (#51): new tests src/services/compact.test.ts, scraper/tests/test_compact.py, e2e/compact.spec.js and the shared fixture src/services/fixtures/compact-fixture.json (with its generator) added to the seal. No existing test or fixture changed.
- **Previous Attestation:** `d7d1696b7f2e72498d266e64eb5da69f362bc7a9085513a87c10b99789162c28`
- **Attestation SHA-256:** `cb53f6c3643fde8352698adc0abf5f4d4706160adbd5bedd45f11b5d26470d3a`

## 2026-12-06T09:46:55Z — `4d0ea26` (PASS)

- **Commit:** `4d0ea26`
- **Timestamp:** `2026-12-06T09:46:55Z`
- **Proof Lock Root SHA-256:** `7de74800dedfa0759fc1b1719c84fb7a423dd41d4866facfea31340da6b46f3b`
- **Verdict:** `PASS`
- **Summary:** Faster journey search and station-name fix: new test scraper/tests/test_station_names.py added to the seal. No existing test changed.
- **Previous Attestation:** `cb53f6c3643fde8352698adc0abf5f4d4706160adbd5bedd45f11b5d26470d3a`
- **Attestation SHA-256:** `02b9d1e53881ea218ed19e07820031553e39986bc223c2d87e48f76cbcbf49b0`

## 2026-12-06T10:13:09Z — `5a857cf` (PASS)

- **Commit:** `5a857cf`
- **Timestamp:** `2026-12-06T10:13:09Z`
- **Proof Lock Root SHA-256:** `c36238f8b3ecd12a8a78f50f68589855cb86e4d2bf1ff2f6a699ee4c5ce7b9f9`
- **Verdict:** `PASS`
- **Summary:** Vertical journey line (#55): new tests src/services/{journey-rows,mode-style,theme-contrast,location-help}.test.ts and e2e/journey-line.spec.js added to the seal. No existing test changed; the sealed screenshot references will need the update-screenshots label.
- **Previous Attestation:** `02b9d1e53881ea218ed19e07820031553e39986bc223c2d87e48f76cbcbf49b0`
- **Attestation SHA-256:** `457cff9543330b8faf3203e25541514666272ed134a5d8804c123c83a8c1d1e2`

## 2026-12-06T10:45:01Z — `4fcc3eb` (PASS)

- **Commit:** `4fcc3eb`
- **Timestamp:** `2026-12-06T10:45:01Z`
- **Proof Lock Root SHA-256:** `b884391e535c8d3aff72a5f7651bc8c34a6b5c7dcf2af27e83b5e249557786b1`
- **Verdict:** `PASS`
- **Summary:** Journey line (#55), after review: screenshot reference images and their sealed hashes from CI's update-screenshots run re-sealed; new test e2e/journey-line-fold.spec.js added. No other test changed.
- **Previous Attestation:** `457cff9543330b8faf3203e25541514666272ed134a5d8804c123c83a8c1d1e2`
- **Attestation SHA-256:** `de0a3fa75c832c82e69d044145d9c4f2e59bf2510277f2f19657c6ef6b62c6d0`

## 2026-12-06T11:22:43Z — `4023d63` (PASS)

- **Commit:** `4023d63`
- **Timestamp:** `2026-12-06T11:22:43Z`
- **Proof Lock Root SHA-256:** `1ad42696f51310f5ba3afa2285cec4920776bb88d4b3b61fd678c840e06a0b44`
- **Verdict:** `PASS`
- **Summary:** Auckland, the first region outside Australia (#44). Sealed tests extended for the new region, none weakened: regions.test.ts (region list gains 'akl'), countries.test.ts (header labels gain 'Auckland, NZ'; the grouping test's pretend NZ region is renamed akl->wlg so it no longer collides with the real one), e2e/countries.spec.js and e2e/welcome.spec.js (lists gain Auckland; dropdowns now check both country groups). New: src/services/auckland.test.ts, e2e/auckland.spec.js. Also re-seals e2e/visual-baselines.spec.js after CI's screenshot commits on #58.
- **Previous Attestation:** `de0a3fa75c832c82e69d044145d9c4f2e59bf2510277f2f19657c6ef6b62c6d0`
- **Attestation SHA-256:** `def0eca2117ebcf39492f0b18aa51b042bf5dd5c4e839dc8f80d371607ac82b3`

## 2026-12-06T20:42:51Z — `04ecfc6` (PASS)

- **Commit:** `04ecfc6`
- **Timestamp:** `2026-12-06T20:42:51Z`
- **Proof Lock Root SHA-256:** `0866cdc895958fb17580f30f2ee8b1d9a0a0ca11af328e47a70b832edcb84d37`
- **Verdict:** `PASS`
- **Summary:** Plan from your location (#60): new tests src/services/from-here.test.ts and e2e/from-here.spec.js added to the seal. No existing test changed.
- **Previous Attestation:** `def0eca2117ebcf39492f0b18aa51b042bf5dd5c4e839dc8f80d371607ac82b3`
- **Attestation SHA-256:** `6448f434d8d1fb6799ae6f81299283566e5cf57e6db42eb05f45b21659ea89aa`
