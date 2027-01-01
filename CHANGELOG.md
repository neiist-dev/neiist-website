# neiist

## [4.23.0](https://github.com/neiist-dev/neiist-website/compare/v4.22.0...v4.23.0) (2027-01-01)


### Features

* **db:** move pickup_deadline to order_items and required on ready ([e8609c5](https://github.com/neiist-dev/neiist-website/commit/e8609c540d5ff87083b7f8e5e27dc7129381a813))
* **db:** update shop repository with pickup deadline ([53fb6a3](https://github.com/neiist-dev/neiist-website/commit/53fb6a3a6f9ad6b677897e54253f315d6afeb149))
* **email:** warn on missing recipients and localize EmailComposerModal ([d05f0e2](https://github.com/neiist-dev/neiist-website/commit/d05f0e27e3de3cc159a0f50c3c8bec1c63101f69))
* **shop:** order inline editing and deadline alerts ([435a734](https://github.com/neiist-dev/neiist-website/commit/435a7341537ae09c8038e5f3ac9d139c5c49626b))
* **shop:** pickup reminders and deadline emails ([ad08b93](https://github.com/neiist-dev/neiist-website/commit/ad08b932908b769d1f3da0704525d84d9378f001))
* **ui:** allow future calendar years, require value date, and modal context menus ([5c02e26](https://github.com/neiist-dev/neiist-website/commit/5c02e26507c0ab31330b906b5fa940cdbfc86c3f))


### Bug Fixes

* **aoc:** only run worker when the event is active ([4786e46](https://github.com/neiist-dev/neiist-website/commit/4786e465a441d8143a0812ecfb83c5d41172043c))
* **db:** use DATE instead of TIMESTAMPZ for pickup_deadline ([6594331](https://github.com/neiist-dev/neiist-website/commit/6594331eada8d9a5001c410784ba941054e3ecbb))

## [4.22.0](https://github.com/neiist-dev/neiist-website/compare/v4.21.1...v4.22.0) (2026-12-27)


### Features

* **admin:** new event ticket form and migrate product form to @fox/ui ([98949c3](https://github.com/neiist-dev/neiist-website/commit/98949c35ae054ca9144410d2109d70c66635eec2))
* all event tickets are a product for unified mangement (even free ([09316a8](https://github.com/neiist-dev/neiist-website/commit/09316a816ec27e710d0376f59c8ddf806edba414))
* **types:** activity and product inheretance and types ([b680103](https://github.com/neiist-dev/neiist-website/commit/b6801033cb0f389afdbf7313f2f8f3772fc2e449))


### Bug Fixes

* **ui:** accordion no hover selection on mobile ([7613bed](https://github.com/neiist-dev/neiist-website/commit/7613bed3adeb2c2f1dae803006fc7848459b820a))
* **ui:** overflow on hidden tooltip text ([6db5067](https://github.com/neiist-dev/neiist-website/commit/6db5067e1a0d9f9b1592f91753f20482a9cd867b))
* **ui:** pill selector more options action ([e50bfae](https://github.com/neiist-dev/neiist-website/commit/e50bfaeae73dd1bdc3654406f800082e1e66d3a2))

## [4.21.1](https://github.com/neiist-dev/neiist-website/compare/v4.21.0...v4.21.1) (2026-12-15)


### Bug Fixes

* **permissions:** gate overview and orders export with shop:export ([8dd96a3](https://github.com/neiist-dev/neiist-website/commit/8dd96a38e8f1146463a0d9e7d7153c9030914d1f))

## [4.21.0](https://github.com/neiist-dev/neiist-website/compare/v4.20.0...v4.21.0) (2026-12-15)


### Features

* **overview:** all filter and data read on sql no PII leak ([202444a](https://github.com/neiist-dev/neiist-website/commit/202444ab9613a3e6eac27ddb54d7f1c2f86407aa))
* **overview:** new shop overview using ui lib components ([225419d](https://github.com/neiist-dev/neiist-website/commit/225419dd36c0e90f0998586bfe00c5abd8128d18))
* **ui:** pill selector component ([26fd398](https://github.com/neiist-dev/neiist-website/commit/26fd398786889c6c3703c0a537040059197909b7))

## [4.20.0](https://github.com/neiist-dev/neiist-website/compare/v4.19.1...v4.20.0) (2026-12-14)


### Features

* **game:** add a scorebaord ([c22e3d7](https://github.com/neiist-dev/neiist-website/commit/c22e3d784467f633172ee02526df9a2db06f2c2a))
* **news:** add aoc winners section and remove cloud annoucement from ([2d0079d](https://github.com/neiist-dev/neiist-website/commit/2d0079d70a5da590d524d5d7751434d94730f5a8))
* **ui:** add data visulization primitives ([f9ffc08](https://github.com/neiist-dev/neiist-website/commit/f9ffc08465079183fbad4237dfe602f7586d5c11))


### Bug Fixes

* **aoc:** description of event ([4370d26](https://github.com/neiist-dev/neiist-website/commit/4370d26ff89e58e884a7600d9874972fb254a318))
* **ui:** heatmap matrix now transposed when "rectangular" on mobile ([5fa5d05](https://github.com/neiist-dev/neiist-website/commit/5fa5d0571662979fbb368f9ed52f6f702e0bacb6))

## [4.19.1](https://github.com/neiist-dev/neiist-website/compare/v4.19.0...v4.19.1) (2026-12-09)


### Bug Fixes

* **discounts:** allow all user or ulimited uses codes on the UI ([f767c1c](https://github.com/neiist-dev/neiist-website/commit/f767c1cbb87195a428a382a4cd574f0529149903))

## [4.19.0](https://github.com/neiist-dev/neiist-website/compare/v4.18.0...v4.19.0) (2026-12-09)


### Features

* **gdpr:** blind hmac tombstone ledger on account deletion ([#742](https://github.com/neiist-dev/neiist-website/issues/742)) ([aec5a95](https://github.com/neiist-dev/neiist-website/commit/aec5a95d33f2222a22224b64efa1b493afce44f1))

## [4.18.0](https://github.com/neiist-dev/neiist-website/compare/v4.17.0...v4.18.0) (2026-12-09)


### Features

* **shop:** unify activity tickets and signup_fields via checkout ([acb99f2](https://github.com/neiist-dev/neiist-website/commit/acb99f2787de3074ff65109aa53a3ab675d51407))


### Bug Fixes

* **activities:** drop qr_signature, guard check-in sync ([d3405a2](https://github.com/neiist-dev/neiist-website/commit/d3405a28bb25e414cdf4e748969400332efa45c1))
* **aoc:** aoc atomic signups and enforce activity capacity ([96f356a](https://github.com/neiist-dev/neiist-website/commit/96f356aa8d224161402852ed44cde3719822f13a))
* **checkout:** auth on satus mbway/apple-pay routes, support free(100%) web orders, pricing/holds ([2ab9e10](https://github.com/neiist-dev/neiist-website/commit/2ab9e10f8e8222e32389aced946f1a1f9d70f391))
* **db:** drop qr_signature, clean up ticket cancellations, update start_voting timestamp ([5ba6735](https://github.com/neiist-dev/neiist-website/commit/5ba6735d1d2fca55f7e1fcd2050c3aa752b2a904))
* deploy scripts, db reset and schema (small logic no implact) ([2d530ff](https://github.com/neiist-dev/neiist-website/commit/2d530ff61369e218257237be1d902f16243206c8))
* **pos:** settle sumup tpa (mobile) server-side, and shift/cart use ([101f044](https://github.com/neiist-dev/neiist-website/commit/101f04428d67d6fcc04614dbfe334878aef9e2f3))
* **rbac:** no permissions leaks between actions, split write//read/delete ([089521d](https://github.com/neiist-dev/neiist-website/commit/089521dc712aaa6d727c523b2bdde328858f4696))
* **redis:** add lock/hold/ttl extension, cap max retries and show/log ([a604ba2](https://github.com/neiist-dev/neiist-website/commit/a604ba274463d4e207bd9729797e2c44e7b57cb9))
* **security:** ipv6 normalization, strip image metadata, email markdown links ([311fce3](https://github.com/neiist-dev/neiist-website/commit/311fce3203bb810c46c81ddef2265a98ad0bdac9))
* **shop:** display variant price ranges and unlist free activity tickets ([bcddd8f](https://github.com/neiist-dev/neiist-website/commit/bcddd8faa29b5d3980c2d6ffb62c94deed9b4d52))
* **shop:** order settlement locking, actions, discounts, and export ([7c3510d](https://github.com/neiist-dev/neiist-website/commit/7c3510d2bbfe78bde3db0c12ebbd2ad562168a83))
* **ui:** on modal naviagate to page, close so page is not blocked ([cf84a47](https://github.com/neiist-dev/neiist-website/commit/cf84a47600651db8d2b4f0c42984dbc0a2f4f983))
* user search limits and auth, email verification with proper page ([bc3569b](https://github.com/neiist-dev/neiist-website/commit/bc3569b97e557bfeb3bb4ef72894d94db2dcaca2))
* **voting:** session export ([4bf4838](https://github.com/neiist-dev/neiist-website/commit/4bf483860d5da7cd65fea69e0854b1a0f075832a))

## [4.17.0](https://github.com/neiist-dev/neiist-website/compare/v4.16.1...v4.17.0) (2026-12-05)


### Features

* **db:** use pgcrypto and enforce signature on activity ticket ([2b7d6c9](https://github.com/neiist-dev/neiist-website/commit/2b7d6c9efa5c0cdeacda7141053c96088bf1c54b))
* **ui:** add header actions slot to Modal and tabular-nums to Badge ([3256266](https://github.com/neiist-dev/neiist-website/commit/32562661223fafb9841b7eee3fa70f2738245908))


### Bug Fixes

* **activities:** enforce paid ticket guards, member auth, and sanitize excel ([46e972c](https://github.com/neiist-dev/neiist-website/commit/46e972cee26a40d6bf46a1efa7acdb639cfb9371))
* **calendar:** secure ics calendar api, delete old google and m365 calendars ([3d6f013](https://github.com/neiist-dev/neiist-website/commit/3d6f013a11c815bbed1ea7b284b21d612876ca75))
* **db:** drop p_allow_manual from check_in_activity ([b2086f7](https://github.com/neiist-dev/neiist-website/commit/b2086f78ae9dc057207ffb9d52b9e9a8020f81e8))
* **dinner:** update dinner page to new activity format ([5d6a57d](https://github.com/neiist-dev/neiist-website/commit/5d6a57de643f3584e5bbc4170f657c9f453530b9))
* **email:** use hosted png logo instead of inline svg ([86dc1f3](https://github.com/neiist-dev/neiist-website/commit/86dc1f33fdd0fa16693567fea9ad8615b072a6f0))
* **email:** use inline svg logo in base email layout ([0acd636](https://github.com/neiist-dev/neiist-website/commit/0acd6366db1e5281015a562bf62d76cfc25ce9a1))
* **events:** enforce login on ticket check-in, offline sync ([8300089](https://github.com/neiist-dev/neiist-website/commit/8300089d254b8aeff6ef9caa31c85e9d7c3d43a6))
* harden CampusRunner scoring ([c44a891](https://github.com/neiist-dev/neiist-website/commit/c44a891e40d6447949e1eab963110b3862a7952b))
* **pos:** add 10min checkout holds as on web checkout ([320c213](https://github.com/neiist-dev/neiist-website/commit/320c213e4d8cde279b47b4a69a10fdbb6985acbd))
* **react:** new version does not need react import for types ([35dffad](https://github.com/neiist-dev/neiist-website/commit/35dffad1d78657fe4de186716c5587e6ae7cbc0d))
* **ui:** remove react import as no longer needed by new react jsx ([08a5f48](https://github.com/neiist-dev/neiist-website/commit/08a5f48d631b9398696c9c9947173d7b9d91112c))
* **user:** version user photo URLs by content hash  ([2a82833](https://github.com/neiist-dev/neiist-website/commit/2a82833bb67450eca75b2493120ec116dbd38f70))
* **voting:** sessions respect GPDR, SSE and image upload security hardened ([298a384](https://github.com/neiist-dev/neiist-website/commit/298a384d61def1f4ed3137ffd7d8235d6b7c94f2))

## [4.16.1](https://github.com/neiist-dev/neiist-website/compare/v4.16.0...v4.16.1) (2026-12-01)


### Bug Fixes

* **aoc:** block usage of neiist own code, placeholder ([015d062](https://github.com/neiist-dev/neiist-website/commit/015d062e281e37675b8af051f3b7639aeca6d11a))

## [4.16.0](https://github.com/neiist-dev/neiist-website/compare/v4.15.0...v4.16.0) (2026-11-30)


### Features

* **aoc:** add scoreboard year selector (for admin or when event is not ongoing) ([fbf66ed](https://github.com/neiist-dev/neiist-website/commit/fbf66ed38a5cac09fff581105991eb2294eb6288))


### Bug Fixes

* **navbar:** follow css vars ([8da55dd](https://github.com/neiist-dev/neiist-website/commit/8da55ddb276962ed1a2e3bae05ef5e44c76196a8))
* **shop:** labels on oders email resend button ([43157bc](https://github.com/neiist-dev/neiist-website/commit/43157bcfbdb18cde9fc47236e128c0c9c5c43715))
* **shop:** save user phone from mbway payment as user phone on ([7128933](https://github.com/neiist-dev/neiist-website/commit/7128933cfc78b68cbd688716e8ea0725b7f2eb51))

## [4.15.0](https://github.com/neiist-dev/neiist-website/compare/v4.14.0...v4.15.0) (2026-11-30)


### Features

* **advent-of-code:** new aoc page with leaderboard and signup ([#771](https://github.com/neiist-dev/neiist-website/issues/771)) ([d2871be](https://github.com/neiist-dev/neiist-website/commit/d2871be612aa9e012e881f2bd603e1627a67cd24))
* **aoc:** job comsumer for aoc sync on redis ttl ([7f6344b](https://github.com/neiist-dev/neiist-website/commit/7f6344b29ec07c9d6abcaf2852966de8692325c5))


### Bug Fixes

* **shop:** increase online payment validation, order cancelation and ([39d0c0b](https://github.com/neiist-dev/neiist-website/commit/39d0c0b4d70dea7c47c773504cb8b0e9d17cab0e))

## [4.14.0](https://github.com/neiist-dev/neiist-website/compare/v4.13.1...v4.14.0) (2026-11-29)


### Features

* **shop:** separated guest checkout permissions ([a3602c2](https://github.com/neiist-dev/neiist-website/commit/a3602c21ef1f7fa14656f76f17703f370f60f38a))
* **ui:** add demo playground for required fields and fix demo card ([b23d3a3](https://github.com/neiist-dev/neiist-website/commit/b23d3a36844a594e73b0ebc55e938df73acb0a97))
* **ui:** required indicator and validation on chanhe with error msg and ([82aadf3](https://github.com/neiist-dev/neiist-website/commit/82aadf38cbc22fb3271453606f14370c93846235))


### Bug Fixes

* enforce rbac permissions on role changes, about us ordering, same ([9390755](https://github.com/neiist-dev/neiist-website/commit/93907551b0ebdcce666692837ddb8fb7c982a0ef))
* **shop:** user phone used on mbway synced to profile and correct save ([c334e22](https://github.com/neiist-dev/neiist-website/commit/c334e228634faeee409a7e4d7e4c7b7ec3630063))
* use new ui lib required api to enforce required fields on froms ([7fd9659](https://github.com/neiist-dev/neiist-website/commit/7fd96593875ce6b5b00e1458ecc3b97f386f7e68))

## [4.13.1](https://github.com/neiist-dev/neiist-website/compare/v4.13.0...v4.13.1) (2026-11-26)


### Bug Fixes

* logout clean all httpOnlyCookies, user profile remove alt_email and ([1cf1027](https://github.com/neiist-dev/neiist-website/commit/1cf1027e0b003d23977a8571570464ae34532370))
* shop order enforece confirmation on all changes and other payment ([3c38101](https://github.com/neiist-dev/neiist-website/commit/3c38101718485275a6a61ccad26297004a6100ca))
* **shop:** shop override with confirm dialog, and image deduplication ([f11d5b8](https://github.com/neiist-dev/neiist-website/commit/f11d5b8bb42f9450bc9273b6a24cd1001af8a472))

## [4.13.0](https://github.com/neiist-dev/neiist-website/compare/v4.12.1...v4.13.0) (2026-11-24)


### Features

* **shop:** update checkout with accept term checkbox, terms and returns ([92a1158](https://github.com/neiist-dev/neiist-website/commit/92a1158046718754ae78b6bb215da54375265438))


### Bug Fixes

* **i18n:** small shop correction ([f6255c1](https://github.com/neiist-dev/neiist-website/commit/f6255c1d6ae38ca6caa4b8428062bb1dd7e8e524))

## [4.12.1](https://github.com/neiist-dev/neiist-website/compare/v4.12.0...v4.12.1) (2026-11-24)


### Bug Fixes

* news page with sweats image ([c8baa45](https://github.com/neiist-dev/neiist-website/commit/c8baa454f42729394874cadea067a6a6ee0e29d8))
* **ui:** colour picker re render loop ([baa2cf2](https://github.com/neiist-dev/neiist-website/commit/baa2cf240f131478230c8b399f3ac648c0967bac))

## [4.12.0](https://github.com/neiist-dev/neiist-website/compare/v4.11.0...v4.12.0) (2026-11-24)


### Features

* **news:** add news page and partnes grid to home page ([9f365b1](https://github.com/neiist-dev/neiist-website/commit/9f365b178add459716092f5d0cef328486f18303))
* **ui:** new TableToolbar and clean primitives for table construction ([a0e5584](https://github.com/neiist-dev/neiist-website/commit/a0e55840a0db08242cbde2ebb565e34f7502e685))


### Bug Fixes

* **calendar:** public o(1) calendar sync and private calendar read only ([c9c5b6a](https://github.com/neiist-dev/neiist-website/commit/c9c5b6a2fc3f18328c3eec50f40121a0c01cf28c))
* imports and format on partnerships ([897066c](https://github.com/neiist-dev/neiist-website/commit/897066cbf6e216c2661b365e182358f22e964051))
* **orders:** disable pickup deadline for cancelled orders ([4254df3](https://github.com/neiist-dev/neiist-website/commit/4254df3d97702b4d778be30daaf4c8d3719abf05))
* **partnerships:** croped images and transparent logos ([a401149](https://github.com/neiist-dev/neiist-website/commit/a401149c802a92194d05b9253cf1e3c4f5cdf3e3))
* **ui:** bento grid image sizes ([06c3dea](https://github.com/neiist-dev/neiist-website/commit/06c3deafcd14f8d9988a0e3809c19808174f9a6c))
* **ui:** image agnostic ui support for image as react node ([ea736dd](https://github.com/neiist-dev/neiist-website/commit/ea736dd038df4a2376a6c73c8fa42589daab833d))
* **ui:** mobile carousel touch drag and bento grid card imnage over ([c86ef69](https://github.com/neiist-dev/neiist-website/commit/c86ef693985563fe7bd0bc489ff9bd3922c1c645))

## [4.11.0](https://github.com/neiist-dev/neiist-website/compare/v4.10.0...v4.11.0) (2026-11-19)


### Features

* **ui:** carousel whit no dependencies and simpler logic ([64f33ae](https://github.com/neiist-dev/neiist-website/commit/64f33ae6056193f85e8854c4ef3ccbde4728cf32))
* **ui:** clean bento grid with reveal and swap modes animation to ([e387614](https://github.com/neiist-dev/neiist-website/commit/e387614804bce82581961fc78c9cb64e5594bf36))


### Bug Fixes

* lazy load one-terminal and some cache and pre render components ([494240c](https://github.com/neiist-dev/neiist-website/commit/494240cc14ca07f889eed9919c1374eda3c4c7af))
* **orders:** show all payment references on orders details ([b220ee1](https://github.com/neiist-dev/neiist-website/commit/b220ee12a30f02f8f55ca987a20e104258b5cc04))

## [4.10.0](https://github.com/neiist-dev/neiist-website/compare/v4.9.0...v4.10.0) (2026-11-18)


### Features

* **orders:** new edit oder modal instead of inline edit ([2f51191](https://github.com/neiist-dev/neiist-website/commit/2f5119129d0aab1e7fac88ec64cb6136037d92a5))


### Bug Fixes

* **auth:** do not catch nextjs internal error ([0887dab](https://github.com/neiist-dev/neiist-website/commit/0887dabcba990a550f757d0c3589207344293362))
* **footer:** center copyright text ([c256016](https://github.com/neiist-dev/neiist-website/commit/c25601673381234e23837807f9b905222acd4ac2))
* prevent redundant client-side auth fetches on mount ([b7528f3](https://github.com/neiist-dev/neiist-website/commit/b7528f3fd6f40777e6d5318d2f5cc01d94de511b))

## [4.9.0](https://github.com/neiist-dev/neiist-website/compare/v4.8.0...v4.9.0) (2026-11-17)


### Features

* register ist user manualy from pos and add members ([0afe320](https://github.com/neiist-dev/neiist-website/commit/0afe320bcbed813f70ce7c11637abf78da8503ff))

## [4.8.0](https://github.com/neiist-dev/neiist-website/compare/v4.7.0...v4.8.0) (2026-11-16)


### Features

* **calendar:** make google calendar available to all users ([88121b8](https://github.com/neiist-dev/neiist-website/commit/88121b8e3acae996f57c7ba00d95192e6a0cda7a))


### Bug Fixes

* **about-us:** enforce academic year filter ([b0c1dcd](https://github.com/neiist-dev/neiist-website/commit/b0c1dcd95c90e46721011629fcd7ae6d2693c03e))
* **activities:** buttons horizontal overflow as no withd was set ([51eaf19](https://github.com/neiist-dev/neiist-website/commit/51eaf19c4ae7849d92bfab565c7fb8f90c3e2d24))
* **email:** add reply to field ([f5228f9](https://github.com/neiist-dev/neiist-website/commit/f5228f909a4ec23b9c674bc44784eb16f055759a))
* **pos:** mobile tpa bridge session force one per device, show correct ([3b1d16f](https://github.com/neiist-dev/neiist-website/commit/3b1d16fa75d177e90b84f05497368b3d457bd980))
* **qrcode:** support 98 bytes max on the encoder ([fd00cee](https://github.com/neiist-dev/neiist-website/commit/fd00ceef1755bd8024904df0d4bd9ed07add584b))
* **shop:** format payment refernces and action button on orders overlay ([6a29a55](https://github.com/neiist-dev/neiist-website/commit/6a29a558439ead96bd8f0eaeb21f0343c64dc909))
* **ui:** confirm dialog ([22f4eb3](https://github.com/neiist-dev/neiist-website/commit/22f4eb308b90b820ea680046e091e7513b75d0af))

## [4.7.0](https://github.com/neiist-dev/neiist-website/compare/v4.6.2...v4.7.0) (2026-11-15)


### Features

* **activities:** events/activities management Notion/DB independet ([e4f4ad3](https://github.com/neiist-dev/neiist-website/commit/e4f4ad30ef2973373c3ad9f906feca860efef5e1))
* add terms of usage and a new legal component ([06cab95](https://github.com/neiist-dev/neiist-website/commit/06cab956914e74c8acb37c17f2099da76731e5a0))
* **auth:** new RBAC permissions for new POS, SHOP and activities ([6f5caff](https://github.com/neiist-dev/neiist-website/commit/6f5caffa5fc6c4482a1acdbedb3cf06d6b90c4a9))
* **db:** campus schedules, payments tables centralization, payment ([f7fe795](https://github.com/neiist-dev/neiist-website/commit/f7fe79513c1596ec03407242a3212f955aec5a3e))
* **db:** update tables and functions for new image architeture ([53e5c2b](https://github.com/neiist-dev/neiist-website/commit/53e5c2b37f8c8a29419c34f500e307f694ef1a39))
* **i18n:** update all dict for new pages and features accross shop, pos ([71267d7](https://github.com/neiist-dev/neiist-website/commit/71267d7c66858b47b687eadf155402ec39cc7aec))
* **images:** unified image upload, and serving architecture ([2f32b56](https://github.com/neiist-dev/neiist-website/commit/2f32b56230d3e3f553ec65903aa6f5b901177d7b))
* **legal:** update terms and conditios of use ([6b6aef4](https://github.com/neiist-dev/neiist-website/commit/6b6aef46e3342dfae63208e680323482d8b27ed1))
* migrate M365 email, SharePoint storage, ([93ffe78](https://github.com/neiist-dev/neiist-website/commit/93ffe7875c5071e44c1392ba7d1e2a467aee4ae6))
* **payment:** refactor checkout to use neiist/ui, mbway support and ([84ccf8d](https://github.com/neiist-dev/neiist-website/commit/84ccf8dab20939cbeac8a40071ebfd659e9e081a))
* **payment:** reorganization of the api routes and types ([176f1c5](https://github.com/neiist-dev/neiist-website/commit/176f1c52cb9da391559942e0f3cc069f41c96937))
* **payments:** add ifthenpay mbway support and SSE for payment ([621e33f](https://github.com/neiist-dev/neiist-website/commit/621e33f304e7473ff846ed8620dc6527a2f06b5d))
* **payments:** sumup app with payment switch deep links as bridge to ([edddcb6](https://github.com/neiist-dev/neiist-website/commit/edddcb6451a405cd439f99c930f98108bb8c61da))
* **pos:** pos system, checkout counter ([3861d29](https://github.com/neiist-dev/neiist-website/commit/3861d296a82b631cbb34525c81d1321ac7259bcc))
* **redis:** setup dev env for redis container and redis shop struct ([1178dd8](https://github.com/neiist-dev/neiist-website/commit/1178dd8fea6f890e9afb1802d356a11fa536a9a8))
* **shop:** inventory data table, preview stock drawer, and shared variant drilldown ([1562ef1](https://github.com/neiist-dev/neiist-website/commit/1562ef1b5764a4fc6f8ad3193ceb08de1af11a6f))
* **shop:** product types, no special categories, campus schedules all ([f35ede3](https://github.com/neiist-dev/neiist-website/commit/f35ede38cbcf5b7c0246668e71e8fd904388ce50))
* **shop:** redis TTL for checkout lifecycle, stock holds and mbway ([c7c9362](https://github.com/neiist-dev/neiist-website/commit/c7c9362480c6b20a6a121042835092a4cf70ef6b))
* **ui:** add datatable filters and fix modal closing ([e05d424](https://github.com/neiist-dev/neiist-website/commit/e05d424723b8d15b5ab58d571ed318ff82c6abb4))
* **ui:** add error to spinner ([0de2b24](https://github.com/neiist-dev/neiist-website/commit/0de2b24714dac142f6c176a910083407e51732f3))
* **ui:** data table row actions menu, popover close guard, tab disable ([98fc788](https://github.com/neiist-dev/neiist-website/commit/98fc788a8c3c489f13749820c4a15ca230a3c38e))
* **ui:** data table with checkmark also shows 3dot menu on touchscreen ([988b896](https://github.com/neiist-dev/neiist-website/commit/988b896508c0a7cf81e3207fd5d9dd8ff959fb5e))


### Bug Fixes

* add seo tags and also small lighthouse complience fixes a11y ([42e6d5e](https://github.com/neiist-dev/neiist-website/commit/42e6d5e577cd538199a7b8cc95fffd591af9deba))
* block postinstall scripts for pnpm, npm and yarnv1 ([a74e731](https://github.com/neiist-dev/neiist-website/commit/a74e731f2b2944e6fa8420529ef9930670a5dec3))
* correct json en pt format for privacy policy and terms of usage ([281efca](https://github.com/neiist-dev/neiist-website/commit/281efca4f5dd383c9d2364bd0584ef39de55c4e5))
* **db:** update orders and remove in-person (reservation) as a payment ([dd0bad4](https://github.com/neiist-dev/neiist-website/commit/dd0bad47c359b8caadaf38b1a874bd4371f2d396))
* **legal:** small correction to terms and contitions of use ([3125842](https://github.com/neiist-dev/neiist-website/commit/3125842d05c9cafb61d29b117a8f81ad363717bc))
* **legal:** updated terms and conditions ([a4f8563](https://github.com/neiist-dev/neiist-website/commit/a4f85630a4ea9426024fd91c0f7273211c7ac348))
* **permissions:** dev override and priority of parent urls (/voting vs ([8a62dae](https://github.com/neiist-dev/neiist-website/commit/8a62daefc0848bf91810aa76ad462d7854b6f95c))
* **ui:** alert now fully respect dom hiearcky and mobile touch functions ([3e22857](https://github.com/neiist-dev/neiist-website/commit/3e22857e55cbb6573ae89bf214264f24602d19dd))
* **ui:** color swatch now properly handles not being a button ([b73cd97](https://github.com/neiist-dev/neiist-website/commit/b73cd970baf6824a65c1f8cf600b99584748bc2c))
* **ui:** scroll wheels with correct indexs to prevent execssieve renders ([f22b8ec](https://github.com/neiist-dev/neiist-website/commit/f22b8eca590f676b0616cb80068c2e2d0670e71c))
* update dependencies and text on cloud announcements ([2fff7be](https://github.com/neiist-dev/neiist-website/commit/2fff7beb29feaf798e59dc5fb50191450b3e0221))
* **user:** rebuild search index only when users cache changes ([#746](https://github.com/neiist-dev/neiist-website/issues/746)) ([4347fe5](https://github.com/neiist-dev/neiist-website/commit/4347fe5b776b849fa03d7405914a66d3228acaa2))

## [4.6.2](https://github.com/neiist-dev/neiist-website/compare/v4.6.1...v4.6.2) (2026-10-22)


### Bug Fixes

* **voting:** submit floating action bar wont show up when changing vote ([8e574f6](https://github.com/neiist-dev/neiist-website/commit/8e574f619ba922897b679dc8dd74e9d1b0717688))

## [4.6.1](https://github.com/neiist-dev/neiist-website/compare/v4.6.0...v4.6.1) (2026-10-22)


### Bug Fixes

* **cve:** update nextjs with patch for RCE cve and deploy worflows ([43a6ee7](https://github.com/neiist-dev/neiist-website/commit/43a6ee721a102f9a06f88aa9e8b58472a9f838b6))
* **deploy:** use nvm correctly and safe parse of github env on action ([f550a8f](https://github.com/neiist-dev/neiist-website/commit/f550a8ffff028c8bdfdb3b25e64fad4ae25ffaf2))
* **ui:** button on action bar floating ([5bd6a34](https://github.com/neiist-dev/neiist-website/commit/5bd6a346679d94e3b5f9edca404e646e3d43f067))

## [4.6.0](https://github.com/neiist-dev/neiist-website/compare/v4.5.1...v4.6.0) (2026-10-20)


### Features

* **ui:** progress bar, floating action bar and selectedble card and ([58da377](https://github.com/neiist-dev/neiist-website/commit/58da3775fab9b971dd47388b2a5506f007f563dd))
* **voting:** multipe options per user UI from neiist/ui ([096f8d9](https://github.com/neiist-dev/neiist-website/commit/096f8d9273915da4524d09bf54ce60dc4e18e663))
* **voting:** support multiple options voting ([7f1568f](https://github.com/neiist-dev/neiist-website/commit/7f1568fe5f727464f91dfc67922f69e7cca67a4a))


### Bug Fixes

* **cloud:** add sweat contest votes link on the annoucements cloud ([ad92c0f](https://github.com/neiist-dev/neiist-website/commit/ad92c0f4d99b2e5f30c4db8d4a1914b9c4b2ebc9))
* **components:** fix year selector navigation logic ([97f9285](https://github.com/neiist-dev/neiist-website/commit/97f9285678b3b43498ba1a9fb4f44de2e324fbf1))
* **shop:** restore order cancellation restock trigger in schema.sql ([c3af0f4](https://github.com/neiist-dev/neiist-website/commit/c3af0f4ce6b05d3feefb66e8c311eaa1d40312aa))
* **user:** role ranking and order on label, activity cascade delete ([3d589d4](https://github.com/neiist-dev/neiist-website/commit/3d589d4a9fd42e54a7ffd61f031456893eaaf27d))
* **voting:** permissions all user can vote ([6a5e3bb](https://github.com/neiist-dev/neiist-website/commit/6a5e3bbfd3939e6a7c734ba81619faa490d3ce2f))
* **voting:** query columns, count distinct voters and update result percentages ([8ef3035](https://github.com/neiist-dev/neiist-website/commit/8ef3035cb417af2df5728257814690cffacad503))
* **year-selector:** add scroll behavior to year navigation links ([1db3a57](https://github.com/neiist-dev/neiist-website/commit/1db3a57c0eb13b1999748c1f2519dd15dbca2a14))

## [4.5.1](https://github.com/neiist-dev/neiist-website/compare/v4.5.0...v4.5.1) (2026-10-17)


### Bug Fixes

* **voting:** reactmarkdown descprition styles ([5ed599c](https://github.com/neiist-dev/neiist-website/commit/5ed599c516c7f60fb31141e4165131875752fcc5))
* **voting:** voting grid number of itens and order item creation ([13dcd97](https://github.com/neiist-dev/neiist-website/commit/13dcd971f7fc1834bca76b5dcc82b88ce59cc47e))

## [4.5.0](https://github.com/neiist-dev/neiist-website/compare/v4.4.0...v4.5.0) (2026-10-16)


### Features

* **voting:** add images to other options SSE refactor ([41341a1](https://github.com/neiist-dev/neiist-website/commit/41341a1885f12f82eabef48053ea9f2c44a212e5))


### Bug Fixes

* **voting:** enfoce start and end date at db business logic ([6368c87](https://github.com/neiist-dev/neiist-website/commit/6368c87ef787fbee6c5cc7cc53128a083f03cd7c))
* **voting:** form not reseting and multiple images and markdown support ([feedaad](https://github.com/neiist-dev/neiist-website/commit/feedaad9f1aaedf806db90b44636be014e91460b))

## [4.4.0](https://github.com/neiist-dev/neiist-website/compare/v4.3.0...v4.4.0) (2026-10-15)


### Features

* **partnerships:** add new partnerships and remove old ones ([a174928](https://github.com/neiist-dev/neiist-website/commit/a174928cfa338d5a2efa0e36e93a02ff140ba9f9))
* **security:** proxy now identifies correctly multiple user behind ([d90746f](https://github.com/neiist-dev/neiist-website/commit/d90746fb9536b2b1b732e0a9077cd48076f36d16))


### Bug Fixes

* **game:** scalling on  mobile, performance and auto scale of textures ([c833129](https://github.com/neiist-dev/neiist-website/commit/c83312903b278185e88f68c2ee14adff34998981))
* **ui:** closing and opening animation, alert style, and multple modals ([be7fb3e](https://github.com/neiist-dev/neiist-website/commit/be7fb3e389203a2473e8ddaacda3d280735ace13))

## [4.3.0](https://github.com/neiist-dev/neiist-website/compare/v4.2.3...v4.3.0) (2026-10-13)


### Features

* **game:** add db table to keep best score per user istid, in future ([e1c0571](https://github.com/neiist-dev/neiist-website/commit/e1c057138d9673d6ed1a62592000f9a86207b7fe))
* **game:** score on db, chrome dino physics ([fce9b83](https://github.com/neiist-dev/neiist-website/commit/fce9b831685d6033a385792d61b91fbca4f7f7fd))
* **homepage:** mini-game and one-terminal ([#739](https://github.com/neiist-dev/neiist-website/issues/739)) ([fa725dc](https://github.com/neiist-dev/neiist-website/commit/fa725dcd9fe8305a122f766443d7a77f9281dcde))
* **ui:** new timepicker drum wheel and small fixes on alert and cards ([e911f62](https://github.com/neiist-dev/neiist-website/commit/e911f627015263925a7aece8d912572cfe6c76d9))

## [4.2.3](https://github.com/neiist-dev/neiist-website/compare/v4.2.2...v4.2.3) (2026-10-10)


### Bug Fixes

* **ui:** modal sizes and close button ([f7436fa](https://github.com/neiist-dev/neiist-website/commit/f7436fa54527a1e1181f378567a76a34afd835d9))

## [4.2.2](https://github.com/neiist-dev/neiist-website/compare/v4.2.1...v4.2.2) (2026-10-01)


### Bug Fixes

* **join-us:** remove banner for join us as recuitment windows as closed ([6e49bdd](https://github.com/neiist-dev/neiist-website/commit/6e49bdd5f6cffb1285e0d74357196bb68d00623e))

## [4.2.1](https://github.com/neiist-dev/neiist-website/compare/v4.2.0...v4.2.1) (2026-09-29)


### Bug Fixes

* **room:** correct the neiist room location and made privacy policy only ([9e538fe](https://github.com/neiist-dev/neiist-website/commit/9e538fe52cc8ec6b5dbd514730798e9c52a295cd))

## [4.2.0](https://github.com/neiist-dev/neiist-website/compare/v4.1.1...v4.2.0) (2026-09-29)


### Features

* **main:** add privacy policy page and link to it on the footer ([4461984](https://github.com/neiist-dev/neiist-website/commit/44619841a2eb0d30fda2cad20245da386579bd61))


### Bug Fixes

* **ui:** heading now supports custom color via param ([db87999](https://github.com/neiist-dev/neiist-website/commit/db87999e8771896b4e27c8ba49858c95c491ddf3))
* update regulamento_sweats_concurso ([a2d8c62](https://github.com/neiist-dev/neiist-website/commit/a2d8c62118af981da09066496bd561a45e4fa87d))

## [4.1.1](https://github.com/neiist-dev/neiist-website/compare/v4.1.0...v4.1.1) (2026-09-26)


### Bug Fixes

* **management:** on roles and permissions tabs only show active ([3c6b850](https://github.com/neiist-dev/neiist-website/commit/3c6b850080f33a41aa0baab463ee2dadbb072694))
* **shop:** empty state for shop all products are achived ([0f9db5c](https://github.com/neiist-dev/neiist-website/commit/0f9db5cbf2125f9b5dd7642c83f01861c0bc6235))

## [3.1.0](https://github.com/neiist-dev/neiist-website/compare/v3.0.0...v3.1.0) (2026-09-26)


### Features

* **about-us:** use new db memberships and academic year filtering, new ([359e533](https://github.com/neiist-dev/neiist-website/commit/359e53399f4e8e114881f5d59215e89c5f5a0c66))
* **actions:** replace all api route logic for teams and members ([d619a04](https://github.com/neiist-dev/neiist-website/commit/d619a04336576d26abd18eba225e2f954caa227d))
* **api:** migrate user, voting and calendar endpoints to RBAC ([e6c1a06](https://github.com/neiist-dev/neiist-website/commit/e6c1a06951fce9614a24bc3008dd36f724913a17))
* **api:** update shop and payment endpoints to the new RBAC permissions ([70892fc](https://github.com/neiist-dev/neiist-website/commit/70892fc202686d656eb07926e8b981f4c5d0f72e))
* **db:** db repositories updated to support the new rbac system and new ([de2bd27](https://github.com/neiist-dev/neiist-website/commit/de2bd277228d9308286ada23cd68779f97320c9d))
* **db:** implement RBAC permissions system, enforce ISTID as VARCHAR(10) and schema cleanup ([44f1dc8](https://github.com/neiist-dev/neiist-website/commit/44f1dc8b9ce38ac3229f8d5fa5e3d0a0dec304c1))
* **db:** user permissions functions refactor into global and department ([700c9bd](https://github.com/neiist-dev/neiist-website/commit/700c9bdccf47b739e979226d57a050fc7e76739e))
* **EventDetails:** implement new RBAC permissions system ([3afc11e](https://github.com/neiist-dev/neiist-website/commit/3afc11e755255b52571f5e5146a92a35564f9e01))
* **home:** new cloud component for hero homepage and SweatsContest ([c9a678e](https://github.com/neiist-dev/neiist-website/commit/c9a678e9d1fe5ad6434eb815f5456afe3aa236c9))
* **management:** new integrated teams and member, users management ([c7886c7](https://github.com/neiist-dev/neiist-website/commit/c7886c7af53f402f21e1aafb30277ad1368d072b))
* **management:** photos member change integrated into members tabs not ([7d9c5e7](https://github.com/neiist-dev/neiist-website/commit/7d9c5e7b404822d892ddeb1d4b983517297dce11))
* **pages:** update permissions checks to use new RBAC system ([f7560be](https://github.com/neiist-dev/neiist-website/commit/f7560be2b1d2f737d4f46b9a9dfe0fa7e624dbd2))
* **permissions:** types for rbac permissions system, multilang ([f58c47d](https://github.com/neiist-dev/neiist-website/commit/f58c47d1263017ee0435975dd57f7574f0846ac4))
* **profile:** update to use new RBAC permissions system ([8e089df](https://github.com/neiist-dev/neiist-website/commit/8e089dfe92cd4d4ae1c9a5172994977b2749b682))
* **search:** new reusable search utilities, server search hook ([8827bad](https://github.com/neiist-dev/neiist-website/commit/8827bad5ad0719628c37b7abb549771c4a73d30e))
* **ui:** allow usage of Next/Image or other ReactNodes objects ([c3cd8ab](https://github.com/neiist-dev/neiist-website/commit/c3cd8abfcfda43859d375e08f323612b2b6d3229))
* **ui:** custom scrollbar for overlay, modals and popup mobile cards ([9c3121c](https://github.com/neiist-dev/neiist-website/commit/9c3121c81b5345adda7d55bc6f1fff27021bf61a))
* **ui:** refactor all components and clean up ([293b87b](https://github.com/neiist-dev/neiist-website/commit/293b87b7cd6de2df4f8d18a2ba0b1ff728c0edb0))
* update user menu to new permissions system and add @neiist/ui ([eafc058](https://github.com/neiist-dev/neiist-website/commit/eafc058cc21e6d7756b6d41fe32f265a3e7be110))
* **user:** update user context to use new permissions system ([e210c63](https://github.com/neiist-dev/neiist-website/commit/e210c638c2216ea7a25941a460548ec562e66bb2))
* **utis:** new academic year utils functions, memberships sorting with ([767b25e](https://github.com/neiist-dev/neiist-website/commit/767b25ea34dfccebf576c6f416a3bac2d030aaa7))


### Bug Fixes

* **db:** add missing column to functions table return ([0200342](https://github.com/neiist-dev/neiist-website/commit/0200342559af202c6a7f7cc4d2f744854df40266))
* **db:** correct permission order to read only user ([0881edd](https://github.com/neiist-dev/neiist-website/commit/0881edd67d21279f6ab6e04b59ff6cb93348523f))
* **db:** function return tables and ids ([8fdcf0e](https://github.com/neiist-dev/neiist-website/commit/8fdcf0e172163adec45d34571f065793eb85257b))
* **db:** function table return types ([05c6077](https://github.com/neiist-dev/neiist-website/commit/05c60777b2db373fa7f4be79e2cd9643761dad6d))
* **mobile:** improve mobile UX of MembershipsTab and RolesTab on mobile ([1a851fa](https://github.com/neiist-dev/neiist-website/commit/1a851faa53d0151d69075872eaf5e2b2f7992c65))
* **notion:** webhook fails if no token for verification exists ([e5e874b](https://github.com/neiist-dev/neiist-website/commit/e5e874b803d0e8686ecc65d09acc8304c60f787a))
* pages that require services accounts now fail gracefully ([ddd155c](https://github.com/neiist-dev/neiist-website/commit/ddd155cf17b6c4bda16d1d0669a0f882d54a0bf8))
* **search:** memoize minisearch indexing correctly and ist prefix search ([b73af96](https://github.com/neiist-dev/neiist-website/commit/b73af96c448452dcf91aefcaa3bcfedb4ed131d4))
* **security:** proxy matcher for api routes and spoofing on rate limit ([1780db6](https://github.com/neiist-dev/neiist-website/commit/1780db6f01f650a6974e34d94af8e1950dd9337b))
* **security:** validate sumup checkout id on reader callback, and shop ([d20b70f](https://github.com/neiist-dev/neiist-website/commit/d20b70f341e6b6c2804ccdbc400fa9b7e67bcc16))
* **seed:** correct seed and init to use the new db struct and new ([1b41872](https://github.com/neiist-dev/neiist-website/commit/1b418722b2d933ed1cd77081faf54695f1734648))
* **setup:** pnpm setup is now reserved use bootstrap, update docs and ([2906d98](https://github.com/neiist-dev/neiist-website/commit/2906d9850971a419f1ec32322bc83b52124957b8))
* **shop:** enforce one payment per order and move status transitions and ([cfc6930](https://github.com/neiist-dev/neiist-website/commit/cfc69306532aa322922dddb4e3ffe65889a15ed8))
* **shop:** only auth user on pos (orders table) can create ordes for ([5680280](https://github.com/neiist-dev/neiist-website/commit/568028040cb5cbcdae59d5f8c5995e1fbcd58e75))
* **ui:** box sizing and border boz to Textarea prevent overflow ([9d04bdc](https://github.com/neiist-dev/neiist-website/commit/9d04bdcf96857b9486a837662f7913ce209e07b4))
* **ui:** multi select with proper search action callback and debounce ([8cc9731](https://github.com/neiist-dev/neiist-website/commit/8cc9731771f8be565d41f930e00fbefa906ce1cc))
* **ui:** propagation of events on modals in complex components and ([41a86ed](https://github.com/neiist-dev/neiist-website/commit/41a86ed4e6875e29475e6720cebf7ed64b7d3156))

## [4.0.0](https://github.com/neiist-dev/neiist-website/compare/v3.0.0...v3.1.0) (2026-09-24)


### Features

* **about-us:** use new db memberships and academic year filtering, new ([359e533](https://github.com/neiist-dev/neiist-website/commit/359e53399f4e8e114881f5d59215e89c5f5a0c66))
* **actions:** replace all api route logic for teams and members ([d619a04](https://github.com/neiist-dev/neiist-website/commit/d619a04336576d26abd18eba225e2f954caa227d))
* **api:** migrate user, voting and calendar endpoints to RBAC ([e6c1a06](https://github.com/neiist-dev/neiist-website/commit/e6c1a06951fce9614a24bc3008dd36f724913a17))
* **api:** update shop and payment endpoints to the new RBAC permissions ([70892fc](https://github.com/neiist-dev/neiist-website/commit/70892fc202686d656eb07926e8b981f4c5d0f72e))
* **db:** db repositories updated to support the new rbac system and new ([de2bd27](https://github.com/neiist-dev/neiist-website/commit/de2bd277228d9308286ada23cd68779f97320c9d))
* **db:** implement RBAC permissions system, enforce ISTID as VARCHAR(10) and schema cleanup ([44f1dc8](https://github.com/neiist-dev/neiist-website/commit/44f1dc8b9ce38ac3229f8d5fa5e3d0a0dec304c1))
* **db:** user permissions functions refactor into global and department ([700c9bd](https://github.com/neiist-dev/neiist-website/commit/700c9bdccf47b739e979226d57a050fc7e76739e))
* **EventDetails:** implement new RBAC permissions system ([3afc11e](https://github.com/neiist-dev/neiist-website/commit/3afc11e755255b52571f5e5146a92a35564f9e01))
* **management:** new integrated teams and member, users management ([c7886c7](https://github.com/neiist-dev/neiist-website/commit/c7886c7af53f402f21e1aafb30277ad1368d072b))
* **management:** photos member change integrated into members tabs not ([7d9c5e7](https://github.com/neiist-dev/neiist-website/commit/7d9c5e7b404822d892ddeb1d4b983517297dce11))
* **pages:** update permissions checks to use new RBAC system ([f7560be](https://github.com/neiist-dev/neiist-website/commit/f7560be2b1d2f737d4f46b9a9dfe0fa7e624dbd2))
* **permissions:** types for rbac permissions system, multilang ([f58c47d](https://github.com/neiist-dev/neiist-website/commit/f58c47d1263017ee0435975dd57f7574f0846ac4))
* **profile:** update to use new RBAC permissions system ([8e089df](https://github.com/neiist-dev/neiist-website/commit/8e089dfe92cd4d4ae1c9a5172994977b2749b682))
* **search:** new reusable search utilities, server search hook ([8827bad](https://github.com/neiist-dev/neiist-website/commit/8827bad5ad0719628c37b7abb549771c4a73d30e))
* **ui:** allow usage of Next/Image or other ReactNodes objects ([c3cd8ab](https://github.com/neiist-dev/neiist-website/commit/c3cd8abfcfda43859d375e08f323612b2b6d3229))
* **ui:** custom scrollbar for overlay, modals and popup mobile cards ([9c3121c](https://github.com/neiist-dev/neiist-website/commit/9c3121c81b5345adda7d55bc6f1fff27021bf61a))
* **ui:** refactor all components and clean up ([293b87b](https://github.com/neiist-dev/neiist-website/commit/293b87b7cd6de2df4f8d18a2ba0b1ff728c0edb0))
* update user menu to new permissions system and add @neiist/ui ([eafc058](https://github.com/neiist-dev/neiist-website/commit/eafc058cc21e6d7756b6d41fe32f265a3e7be110))
* **user:** update user context to use new permissions system ([e210c63](https://github.com/neiist-dev/neiist-website/commit/e210c638c2216ea7a25941a460548ec562e66bb2))
* **utis:** new academic year utils functions, memberships sorting with ([767b25e](https://github.com/neiist-dev/neiist-website/commit/767b25ea34dfccebf576c6f416a3bac2d030aaa7))


### Bug Fixes

* **db:** add missing column to functions table return ([0200342](https://github.com/neiist-dev/neiist-website/commit/0200342559af202c6a7f7cc4d2f744854df40266))
* **db:** correct permission order to read only user ([0881edd](https://github.com/neiist-dev/neiist-website/commit/0881edd67d21279f6ab6e04b59ff6cb93348523f))
* **db:** function return tables and ids ([8fdcf0e](https://github.com/neiist-dev/neiist-website/commit/8fdcf0e172163adec45d34571f065793eb85257b))
* **db:** function table return types ([05c6077](https://github.com/neiist-dev/neiist-website/commit/05c60777b2db373fa7f4be79e2cd9643761dad6d))
* **mobile:** improve mobile UX of MembershipsTab and RolesTab on mobile ([1a851fa](https://github.com/neiist-dev/neiist-website/commit/1a851faa53d0151d69075872eaf5e2b2f7992c65))
* **notion:** webhook fails if no token for verification exists ([e5e874b](https://github.com/neiist-dev/neiist-website/commit/e5e874b803d0e8686ecc65d09acc8304c60f787a))
* **search:** memoize minisearch indexing correctly and ist prefix search ([b73af96](https://github.com/neiist-dev/neiist-website/commit/b73af96c448452dcf91aefcaa3bcfedb4ed131d4))
* **security:** proxy matcher for api routes and spoofing on rate limit ([1780db6](https://github.com/neiist-dev/neiist-website/commit/1780db6f01f650a6974e34d94af8e1950dd9337b))
* **security:** validate sumup checkout id on reader callback, and shop ([d20b70f](https://github.com/neiist-dev/neiist-website/commit/d20b70f341e6b6c2804ccdbc400fa9b7e67bcc16))
* **seed:** correct seed and init to use the new db struct and new ([1b41872](https://github.com/neiist-dev/neiist-website/commit/1b418722b2d933ed1cd77081faf54695f1734648))
* **setup:** pnpm setup is now reserved use bootstrap, update docs and ([2906d98](https://github.com/neiist-dev/neiist-website/commit/2906d9850971a419f1ec32322bc83b52124957b8))
* **shop:** enforce one payment per order and move status transitions and ([cfc6930](https://github.com/neiist-dev/neiist-website/commit/cfc69306532aa322922dddb4e3ffe65889a15ed8))
* **shop:** only auth user on pos (orders table) can create ordes for ([5680280](https://github.com/neiist-dev/neiist-website/commit/568028040cb5cbcdae59d5f8c5995e1fbcd58e75))
* **ui:** box sizing and border boz to Textarea prevent overflow ([9d04bdc](https://github.com/neiist-dev/neiist-website/commit/9d04bdcf96857b9486a837662f7913ce209e07b4))
* **ui:** multi select with proper search action callback and debounce ([8cc9731](https://github.com/neiist-dev/neiist-website/commit/8cc9731771f8be565d41f930e00fbefa906ce1cc))
* **ui:** propagation of events on modals in complex components and ([41a86ed](https://github.com/neiist-dev/neiist-website/commit/41a86ed4e6875e29475e6720cebf7ed64b7d3156))

## [3.0.0](https://github.com/neiist-dev/neiist-website/compare/v2.0.0...v3.0.0) (2026-09-08)


### ⚠ BREAKING CHANGES

* **deploy:** build on github actions, send only built artifact to

### Features

* add nextjs cache to build step on github action ([03591bc](https://github.com/neiist-dev/neiist-website/commit/03591bc7acc0bc90d02a7b514c10c2e42a2dca92))
* **campuses:** add to about us page a campus room location tabs ([c8fdbd7](https://github.com/neiist-dev/neiist-website/commit/c8fdbd787aa61a5f8a21f0ff48d0afa4397dfa37))
* **deploy:** build on github actions, send only built artifact to ([064667a](https://github.com/neiist-dev/neiist-website/commit/064667abec484c74b8d72ec5c3e82bf47aff7a48))
* **homepage:** update copyright to 2026 remove Partnerships from home ([6dee5a0](https://github.com/neiist-dev/neiist-website/commit/6dee5a062ae4086d20f54e0fe777f33ad09076b7))
* **shop:** image uploads api stored in data/ get route via filename ([4b34079](https://github.com/neiist-dev/neiist-website/commit/4b34079e3d656edfefca8b3ef42679d5c81d64c1))
* **ui:** implement ui library @neiist/ui as a sub package ([6924125](https://github.com/neiist-dev/neiist-website/commit/692412589bfe909fe02185508fc0854581d426f5))
* **ui:** separate client components from RSC ones, accordion refactor ([d578b3b](https://github.com/neiist-dev/neiist-website/commit/d578b3b0c2711513e0fa27fd13f1591149a44efe))


### Bug Fixes

* **ui-tabs:** animation and corner blue accent line ([1b8437f](https://github.com/neiist-dev/neiist-website/commit/1b8437faea9ffa1da2ed2a1926aaff2a3fd0da23))

## [2.0.0](https://github.com/neiist-dev/neiist-website/compare/v1.16.1...v2.0.0) (2026-09-02)


### ⚠ BREAKING CHANGES

* migrate to pnpm, new db seed script and updated deployments

### Features

* **cache:** add revalidateTag to all mutation API routesupdateTag ([a3a96a1](https://github.com/neiist-dev/neiist-website/commit/a3a96a10c4d3a753461e9fd81f3e3bc05e3824cb))
* **ci:** add lint, type check and formating to an action run ([d49db3b](https://github.com/neiist-dev/neiist-website/commit/d49db3b72220c4d00f948ee83cd81f8e63a8b7ca))
* **db:** add sql batch functions (memberships, department roles, products) and stale order query ([a38f3ce](https://github.com/neiist-dev/neiist-website/commit/a38f3cebfe2e973b7173ff6ccaeab06b7683fa4c))
* **dinner:** disable dinner page (only for admins, remove from nav) ([cbc45e7](https://github.com/neiist-dev/neiist-website/commit/cbc45e7fe8963b8b26f07f90ea8d7a2c7b8faee3))
* **drive:** separated util for drive upload and jwt crypto fix ([aa01bf3](https://github.com/neiist-dev/neiist-website/commit/aa01bf378ea4a03e520f8d573eeb47938e046d56))
* **error:** add error page, default error pages ([46d00ff](https://github.com/neiist-dev/neiist-website/commit/46d00ff94e177661591e9d571aa2d832dab579e5))
* **i18n:** add cookie-based i18n (en, pt) with server-side dictionaries ([f0bfd19](https://github.com/neiist-dev/neiist-website/commit/f0bfd19382a4a58cc21ddeec706f2e789bd90fe3))
* **joinUs:** add join us banner to about us page ([e34f0a0](https://github.com/neiist-dev/neiist-website/commit/e34f0a07a72e9c73b816a0f6bf23b33c472b28b5))
* load google service accouts from env not from json files ([b173609](https://github.com/neiist-dev/neiist-website/commit/b17360982087fee3f3831fb9a336bd46498d558f))
* **navbar:** language switcher on mobile is on the dropdwon menu ([8150103](https://github.com/neiist-dev/neiist-website/commit/8150103f8a656175cda76d76ec989b8484448cd5))
* **orders:** add archive option (only show current academic year orders) ([1c4a182](https://github.com/neiist-dev/neiist-website/commit/1c4a182195855ae991477f254344e4f584ae67dd))
* **permissions:** centralize all roles and permissions checks ([62ad383](https://github.com/neiist-dev/neiist-website/commit/62ad383a58a4459fd060e04ef61f22f2d61bd872))
* **search:** new universal search, implemented with mini search engine ([a69122c](https://github.com/neiist-dev/neiist-website/commit/a69122c9bc89008bfd06bbc0d097f7496ba1fda0))
* **shop:** add cascading flyout menu to filter product variants ([8c84070](https://github.com/neiist-dev/neiist-website/commit/8c84070c3a00807b96d21a05af4d376386826be8))
* **shop:** add estimated delivery and customizable size SizeGuideEditor ([c5e6786](https://github.com/neiist-dev/neiist-website/commit/c5e678610389fad87972c2026f72aee6d276b57a))
* **shop:** add order_start sql functions logic and UI updates ([8409e22](https://github.com/neiist-dev/neiist-website/commit/8409e2250a74e77ee4fef9f42928bda9b2fcfdd5))
* **shop:** introduce campus schedule modal and unify pending payment overlays ([5a1eea0](https://github.com/neiist-dev/neiist-website/commit/5a1eea0046fe17b7e8ed3049d82f0114034abb9a))
* **shop:** startup instrumentation for auto-cancel and db seeding ([3778099](https://github.com/neiist-dev/neiist-website/commit/3778099b55bcda195af2cdecef1206ea2c3b87d6))
* update packages with security vulnerabilities ([141b9f8](https://github.com/neiist-dev/neiist-website/commit/141b9f832050197dfe030752cb57e86bd6c7cf22))
* **user:** implement GDPR-compliant account deletion with order pii redaction ([4a7e820](https://github.com/neiist-dev/neiist-website/commit/4a7e820f6fbea77e8ce313359e5607bd26d3bb1c))
* **voting:** better mobile ui, voting session tabs, vote feedback, and route suspense ([67e40cc](https://github.com/neiist-dev/neiist-website/commit/67e40cc55cc49460dd37d8281dda69b48456a383))
* **votingSystem:** optimize SSE pub/sub architecture and fix stale state amnesia ([41154f9](https://github.com/neiist-dev/neiist-website/commit/41154f91d36e34e240d4f1cfdaf04261b83cc8e7))


### Bug Fixes

* **api:** nextjs pre-render breaking and using NextRequest to parse url ([e3dd516](https://github.com/neiist-dev/neiist-website/commit/e3dd5164270606381905e5c1d379de9952efaf82))
* **api:** use correct base url on callback route fenix ([181420b](https://github.com/neiist-dev/neiist-website/commit/181420b802eafbabef699b04f6938484638a0aa4))
* **app:** wrap user context in suspense and add app general loading spinner ([b500ed4](https://github.com/neiist-dev/neiist-website/commit/b500ed413130b3413812c0ca736d1e0a5125a739))
* **auth:** await cookies() outside of try/catch block so it doesnt break ([59d4424](https://github.com/neiist-dev/neiist-website/commit/59d442420ca3f302b3fbc5a2bfd5d690fd0f3ed9))
* **auth:** fix post-login destination redirects and refactor server auth helpers ([f2a77e4](https://github.com/neiist-dev/neiist-website/commit/f2a77e404e20435ae09a041fcea8b9425e4f1771)), closes [#678](https://github.com/neiist-dev/neiist-website/issues/678)
* **auth:** migrate to standard Web Crypto API for JWT verification and signing ([9a8c83d](https://github.com/neiist-dev/neiist-website/commit/9a8c83d497c01085cd1a3857444d4ca95144f212))
* **auth:** protect routes and server pages with requireRoles using new jwt, order PII Redaction ([8417213](https://github.com/neiist-dev/neiist-website/commit/8417213ed3c0f62d3cfcf9267a72f9ed90c115f4))
* **calendar:** decouple notion webhook response from events sync to db ([de02d33](https://github.com/neiist-dev/neiist-website/commit/de02d3319c3d6de372ef40bc694a293124b76e00))
* **ci:** generate nextjs types before running lint and type checker ([74f092f](https://github.com/neiist-dev/neiist-website/commit/74f092f5167147e22536ce55ae3c50b16c7ff554))
* **ci:** make deploy workflow depend on the lint workflow ([99ab3bd](https://github.com/neiist-dev/neiist-website/commit/99ab3bd35be7abed9267bdd1b77cfaa844766919))
* **ci:** stage deploy blocked until sucessful linting ([b4e0724](https://github.com/neiist-dev/neiist-website/commit/b4e07243e9468572497aef5c19d34a71cd6ec54c))
* **deploy:** correct git tags fetching on the server ([ca2a9ec](https://github.com/neiist-dev/neiist-website/commit/ca2a9ec14cbfa2a37fbeacb1f67cc71a3c5755ca))
* **layout:** replace self-loopback HTTP fetch with a server side call to ([311845a](https://github.com/neiist-dev/neiist-website/commit/311845a9db1f3b64d934acb8f4ba4bb3856eb2df))
* **layout:** static render navbar only auth widget is dynamic ([7354025](https://github.com/neiist-dev/neiist-website/commit/7354025dc6ca1ce06ec562f4135223f476ddf650))
* **login:** use correct base url on redirect ([6223f35](https://github.com/neiist-dev/neiist-website/commit/6223f357658ce85ff54e2e5c579622ef73324ec7))
* navbar dropdown on 768px devices and icon picker search adjust ([0171143](https://github.com/neiist-dev/neiist-website/commit/01711437e6c32d4a069329f42e21cda43968aeeb))
* **scripts:** manage manage-calendars, setup google and setup notion ([a1cb866](https://github.com/neiist-dev/neiist-website/commit/a1cb8662e23d1770969ebceb6c7f8f8e44a29ff9))
* **shop:** prevent race condion and duplicate emails in order finalization ([87e11e2](https://github.com/neiist-dev/neiist-website/commit/87e11e269d150a477ac52a944532b8f9e8206971))
* **sumup:** singleton client error handeling and overlay index ([fca7aa4](https://github.com/neiist-dev/neiist-website/commit/fca7aa48adc9b1b153ecfeaede73773e803e8d99))
* **sumup:** verify exact cent amount match and currencybind ([d034dcf](https://github.com/neiist-dev/neiist-website/commit/d034dcf62a48fba583b3938d595ca3b4ad8b720d))


### Miscellaneous Chores

* migrate to pnpm, new db seed script and updated deployments ([55ff382](https://github.com/neiist-dev/neiist-website/commit/55ff382af397652d7d7119b306e2416d651cc847)), closes [#656](https://github.com/neiist-dev/neiist-website/issues/656)

## [1.16.1](https://github.com/neiist-dev/neiist-website/compare/v1.16.0...v1.16.1) (2026-05-20)


### Bug Fixes

* **deploy:** pm2 check on github action ([7df9229](https://github.com/neiist-dev/neiist-website/commit/7df9229fc572f2907cafe607e07dbeaacfb2f35c))
* **styles:** adjust margins and alignment for improved layout on DinnerPage ([8839a0c](https://github.com/neiist-dev/neiist-website/commit/8839a0c2b19b87187494dd599f1fb756e823e0ca))
* **styles:** adjust margins and layout for improved spacing on DinnerPage ([92331e9](https://github.com/neiist-dev/neiist-website/commit/92331e9917b88df2bae62f1f76bb1ae896d720ef))
* **styles:** normalize margins for main title and welcome message in DinnerSurprises ([0b9de7f](https://github.com/neiist-dev/neiist-website/commit/0b9de7fcfb606a3163f4bcd0ba532b2c42b19aa0))

## [1.16.0](https://github.com/neiist-dev/neiist-website/compare/1.15.0...v1.16.0) (2026-05-19)


### Features

* **dinner:** add voting button and styles to UnlockedDinnerPage ([b662315](https://github.com/neiist-dev/neiist-website/commit/b662315ef79891067de0e8bf97b2e353cfdb5c69))
* migrate google api to google service accounts. Script to backup db prod and staging ([bc83bc4](https://github.com/neiist-dev/neiist-website/commit/bc83bc461d92065d7f4f51804b3de97ed47a267a))
* **voting:** new pg_notify based SSE backend. New pages for management, vote and wait for voting to start. Make shop filtering components universal. ([9d1422e](https://github.com/neiist-dev/neiist-website/commit/9d1422e6b42192e4fb84f627d638559edc7df141))
* **voting:** voting system using postgres state sync between client ([5d0a9f9](https://github.com/neiist-dev/neiist-website/commit/5d0a9f901ef9c896915e561e9a00b6afa3dba499))


### Bug Fixes

* **dinner:** refactor dinner page logic and state handling ([c9bf727](https://github.com/neiist-dev/neiist-website/commit/c9bf7275fd36eb251f3d14ea44c69bdb8fa64e19))
* **voting:** fix SSE and pg_notify memory and db connections leak. UI/UX improvements on the user vonting screen ([c20dc75](https://github.com/neiist-dev/neiist-website/commit/c20dc7516db350f3eb97cc7717e9f8e8eea617e3))

## [1.14.3](https://github.com/neiist-dev/neiist-website/compare/v1.14.2...v1.14.3) (2026-05-13)


### Bug Fixes

* **auth:** auth and account creation for user with multiple courses ([20c9d69](https://github.com/neiist-dev/neiist-website/commit/20c9d69e7f8e3f9e7a09b6d5f0da00a47ee5a38d))

## [1.14.2](https://github.com/neiist-dev/neiist-website/compare/v1.14.1...v1.14.2) (2026-05-13)


### Bug Fixes

* **discount:** rename folder struct ([c67088c](https://github.com/neiist-dev/neiist-website/commit/c67088cb728fdfe10ee4109f264a72b7e7d69ff8))
* **discount:** separated page to manage and create codes ([ed57dab](https://github.com/neiist-dev/neiist-website/commit/ed57dabc158fc53bf08aaa068edf2c277e7af63a))
* **email:** use getFirstandLastName for discount emails ([88db331](https://github.com/neiist-dev/neiist-website/commit/88db3316b02fd47c38b27f3f2ee0a6a1d250a5dd))

## [1.14.1](https://github.com/neiist-dev/neiist-website/compare/v1.14.0...v1.14.1) (2026-05-12)


### Bug Fixes

* **shop:** allow sending discount code to external emails (non neiist ([aae8b4b](https://github.com/neiist-dev/neiist-website/commit/aae8b4b45e6ae31d34b5d025f06acac42d968fc5))

## [1.14.0](https://github.com/neiist-dev/neiist-website/compare/v1.13.6...v1.14.0) (2026-05-12)


### Features

* **shop:** discount codes. Ability to create and manage codes, send ([b2165b7](https://github.com/neiist-dev/neiist-website/commit/b2165b7ade394e0cea6f05fcfa8bb55b69538cc4))
* **shop:** variants and names of products all centralized. Clean up and ([b789e2e](https://github.com/neiist-dev/neiist-website/commit/b789e2e6d5483468cd40061c1b7d123c88e7e7ef))


### Bug Fixes

* **email:** email editor css on DiscountCodesDashboard ([b4d7b66](https://github.com/neiist-dev/neiist-website/commit/b4d7b663f2022c7c45a1f138672195dc74ffa5ae))
* **shop:** dicount code managment page button on shop managment ([2571eee](https://github.com/neiist-dev/neiist-website/commit/2571eee78ce8685a8833a23cb4b69159c8dc7d6d))
* **shop:** email editor for discountEmail now supports more variables ([9ac80ca](https://github.com/neiist-dev/neiist-website/commit/9ac80ca2b78d44878e9dbdbb30e3ffcdd7f787ef))
* **toast:** add toast notifications instead of inline erros for ([4ac4853](https://github.com/neiist-dev/neiist-website/commit/4ac4853971b4247285cbfce70aa2924acc35da54))

## [1.13.6](https://github.com/neiist-dev/neiist-website/compare/v1.13.5...v1.13.6) (2026-05-06)


### Bug Fixes

* **shop:** all db to object mappers use the new product variants parser ([f2574c5](https://github.com/neiist-dev/neiist-website/commit/f2574c5c2166c0a7366caa4a76c48b9eafb6e7c6))

## [1.13.5](https://github.com/neiist-dev/neiist-website/compare/v1.13.4...v1.13.5) (2026-05-06)


### Bug Fixes

* **shop:** product variants are now correctly order and saved ([3700853](https://github.com/neiist-dev/neiist-website/commit/37008539b0b7cd2689104def912630d3a5f6e640))

## [1.13.4](https://github.com/neiist-dev/neiist-website/compare/v1.13.3...v1.13.4) (2026-05-04)


### Bug Fixes

* **shop:** when POS flow fails/exit set order as pending (in-person) as ([08ca0fc](https://github.com/neiist-dev/neiist-website/commit/08ca0fca0936e9cde69648c1f2c4a0ffd235170b))

## [1.13.3](https://github.com/neiist-dev/neiist-website/compare/v1.13.2...v1.13.3) (2026-05-04)


### Bug Fixes

* **orders:** add updated_by/updated_at fields to track alterations to orders. Also added to excel export. ([5efd9e9](https://github.com/neiist-dev/neiist-website/commit/5efd9e9fc247f415cf5133f2cd485cdc6e40bdef))

## [1.13.2](https://github.com/neiist-dev/neiist-website/compare/v1.13.1...v1.13.2) (2026-05-04)


### Bug Fixes

* **shop:** show on NewOrderModal and PosPaymentOverlay POS flow the ([aedc23c](https://github.com/neiist-dev/neiist-website/commit/aedc23c05f059a9ea67058eb281f66e0062c6344))

## [1.13.1](https://github.com/neiist-dev/neiist-website/compare/v1.13.0...v1.13.1) (2026-05-04)


### Bug Fixes

* **shop:** add links for availability on tagus and alameda, new custom ([2bcfcfb](https://github.com/neiist-dev/neiist-website/commit/2bcfcfb0b0003fafba125f45380fa43d83b92136))

## [1.13.0](https://github.com/neiist-dev/neiist-website/compare/v1.12.0...v1.13.0) (2026-05-04)


### Features

* **security:** add bot protection, sitemap and robots.txt ([09d1a49](https://github.com/neiist-dev/neiist-website/commit/09d1a49438438b8d9f6113f30644c9a5de3b38a4))


### Bug Fixes

* **shop:** add override for status labels, with conditional messages for ([3d72068](https://github.com/neiist-dev/neiist-website/commit/3d720683f4db6a1ab37eb60bf04efc58765a0d4f))

## [1.12.0](https://github.com/neiist-dev/neiist-website/compare/v1.11.0...v1.12.0) (2026-05-01)


### Features

* **shop:** allow selling to guest user for now only admin can via ([a3f9651](https://github.com/neiist-dev/neiist-website/commit/a3f96514f2f194dc9962e224859e10f74ac7095c))

## [1.11.0](https://github.com/neiist-dev/neiist-website/compare/v1.10.2...v1.11.0) (2026-05-01)


### Features

* **orderStatus:** refactor order status so they are centerlized and can ([dc0d287](https://github.com/neiist-dev/neiist-website/commit/dc0d287dff9d2b9999d1e6eff6c3d2eaa168d9e2))


### Bug Fixes

* **dinnerProdcut:** allow multiple products of same special category ([41e5fe8](https://github.com/neiist-dev/neiist-website/commit/41e5fe80b49971a4f588a9164eac4cb5a2078a6e))
* **shop:** make payment_reference and order number visible at all times ([18583ce](https://github.com/neiist-dev/neiist-website/commit/18583ce132c12303c347838cb3b757c59a19cdb2))

## [1.10.2](https://github.com/neiist-dev/neiist-website/compare/v1.10.1...v1.10.2) (2026-04-30)


### Bug Fixes

* **email:** add open hours for NEIIST to email and ShopCheckoutOverlay ([7f1732d](https://github.com/neiist-dev/neiist-website/commit/7f1732dfbcce78d1a0a82acc08c9e5701b214051))
* **shop:** progres steps for special categories, show on order details ([3026a0a](https://github.com/neiist-dev/neiist-website/commit/3026a0ab122d1a31da04bb932ab6386b2325fc03))

## 1.0.0 (2026-04-30)


### ⚠ BREAKING CHANGES

* new unified user roles checks
* add new fields to user db now it also store the github and linkdin usernames
* **db:** normalize database to 3NF/BCNF all functions updated to send data in a trasnparent way to the application
* **pre-commit:** setup pre-commit hooks with husky
* new middleware + api's for updated db structure
* Now using NextJS framework
* rewrite backend in typescript ([#450](https://github.com/neiist-dev/neiist-website/issues/450))

### Features

* about us page new design ([99af392](https://github.com/neiist-dev/neiist-website/commit/99af392221c8d313c6c61a75bd7b6be3e79c772a))
* **about-us:** new about us page built dynamically with db membership data ([a32507e](https://github.com/neiist-dev/neiist-website/commit/a32507eb4fa8de6e1b403e87b7e0fdc026f437db))
* **about-us:** visual drag-and-drop editor for the about-us page roles hierarchy. Use dnd-kit package. ([d249c58](https://github.com/neiist-dev/neiist-website/commit/d249c5890907b91f01ca9102d79fc23bf89bc256))
* Activities page ([e9fb8cb](https://github.com/neiist-dev/neiist-website/commit/e9fb8cb8208d9b35c67ad07664340fa9387eff41)), closes [#582](https://github.com/neiist-dev/neiist-website/issues/582)
* **activities:** new calendar style and EventsDetails modal ([687b766](https://github.com/neiist-dev/neiist-website/commit/687b76678b8971a53186a85102692c83d44b0d3f))
* **ActivitiesSlider:** activities slider for the homepage (needs some admin page to manage or blog integration) ([ea9021a](https://github.com/neiist-dev/neiist-website/commit/ea9021a97ce880d51acadab8d34bd1e0245dc4ea))
* add a maintenance page (Closes [#469](https://github.com/neiist-dev/neiist-website/issues/469)) ([6aa4fbd](https://github.com/neiist-dev/neiist-website/commit/6aa4fbd8e7fb02cc76db4e8a4e44ee7acfe32bef))
* Add Advent of Code 2024 NEIIST x Cloudflare as an html page ([#388](https://github.com/neiist-dev/neiist-website/issues/388)) ([ac119f3](https://github.com/neiist-dev/neiist-website/commit/ac119f3096e342fa1d035fb02c49af557f1154b3))
* add apple pay sumup integration ([c2dbebc](https://github.com/neiist-dev/neiist-website/commit/c2dbebc8c61c95765afaea00589a143242a83360))
* add Code of Conduct and contributing guidelines ([c6c8b55](https://github.com/neiist-dev/neiist-website/commit/c6c8b55138002b0f32de24820f7d57a0068bc1cc))
* add confirmation dialogs for all order realted operations ([062f76d](https://github.com/neiist-dev/neiist-website/commit/062f76d9ffb3b059608f068f0d8f05f2c90ade7d))
* add feature and bug issue templates ([ab69477](https://github.com/neiist-dev/neiist-website/commit/ab694770ea28c43569f79355b68e49baf7410312))
* add fuse.js to the website, used for all the search functionality ([ddc517b](https://github.com/neiist-dev/neiist-website/commit/ddc517b51e54e67529f33e7133f6f1e1a05196cd))
* add new fields to user db now it also store the github and linkdin usernames ([3e1a4a9](https://github.com/neiist-dev/neiist-website/commit/3e1a4a9187ae60a3af63b03a59bd08f00e312336))
* add new user role (shop manager) ([6fd8eee](https://github.com/neiist-dev/neiist-website/commit/6fd8eee38ff0e0ea01a2865e8a3fd6ddb5723fa1))
* add pickup_deadline to orders (sql, dbUtils and ui/ux) ([ed6a277](https://github.com/neiist-dev/neiist-website/commit/ed6a277485563d046809641de8f4db3e0f203479))
* add size guide ([a741474](https://github.com/neiist-dev/neiist-website/commit/a74147440b80c4480fb9fda044951bec6dc4c43c))
* add toast feedback to event details actions ([#633](https://github.com/neiist-dev/neiist-website/issues/633)) ([9c2183c](https://github.com/neiist-dev/neiist-website/commit/9c2183c927d05f5682f59dfc10510bca353e33f4))
* add toast notifications with Soonner ([5af06dc](https://github.com/neiist-dev/neiist-website/commit/5af06dc013fca5a3ea4262b72fb1e85e773e912d))
* add trigger on orders to restock limited stock items on order cancellation ([6d64cb2](https://github.com/neiist-dev/neiist-website/commit/6d64cb20cf47e1264d8634d3b340f523a3acc3dc))
* added created_by property to orders table. ([ef0b0e7](https://github.com/neiist-dev/neiist-website/commit/ef0b0e76d66244e7bc2226acaee56a3cfde0a439))
* admin and coordinators can edit orders (campus, itens, phone ([d060212](https://github.com/neiist-dev/neiist-website/commit/d060212089b39be3494f14c7364c24dee43b3285)), closes [#626](https://github.com/neiist-dev/neiist-website/issues/626)
* **admin:** admin management pages for departments (teams and admin bodies), roles in each department and their access level, members of each department and their role. ([d72880e](https://github.com/neiist-dev/neiist-website/commit/d72880ec8c5a49456de567a4e5985c51821857b1))
* **adminApi:** new admin api, manage user and permissions + code cleanup ([71554a6](https://github.com/neiist-dev/neiist-website/commit/71554a6db5daf70d0f771a8aafa54e74a6b44f9e))
* **admin:** wip admin page and collab manaager + user roles ([3c0c32a](https://github.com/neiist-dev/neiist-website/commit/3c0c32a3dfb19bf9c21c6685ceacee7f9bb80bc3))
* AoC page ([#387](https://github.com/neiist-dev/neiist-website/issues/387)) ([751b315](https://github.com/neiist-dev/neiist-website/commit/751b315e9173d3bc510a703e2151efe2e6ee657f))
* **aoc:** add AoC page and styles ([#380](https://github.com/neiist-dev/neiist-website/issues/380)) ([a0b65af](https://github.com/neiist-dev/neiist-website/commit/a0b65af50ee41308a445baadb3f6c6686dc8e6d2))
* **auth:** add OAuth state cookie for CSRF protection ([3405bd8](https://github.com/neiist-dev/neiist-website/commit/3405bd88b0a87bb958d1e0451279d631d6c6f662))
* **auth:** implement refresh token endpoint ([2c37009](https://github.com/neiist-dev/neiist-website/commit/2c37009dbe5747b0d0499db7de5de9ad956a04a4))
* **auth:** persist return URL across OAuth flow and restore after login ([e1b89e3](https://github.com/neiist-dev/neiist-website/commit/e1b89e32fb9852fc0d867ce7732d7d33cf0ca5d5))
* **cart:** improve item spacing and update imageWrapper max-width ([e58a189](https://github.com/neiist-dev/neiist-website/commit/e58a189ae48d94ef8f9a6de602a05db17ae59ec8))
* centraize email sending logic nodemailer util ([453c532](https://github.com/neiist-dev/neiist-website/commit/453c5328d7ed3d7adf60d20b7c793892087bf081))
* checkout page ([a8f883f](https://github.com/neiist-dev/neiist-website/commit/a8f883f8a463753395bd42a4f0e66553574a9fbf))
* close shop only acessible for admins ([d8ee7ea](https://github.com/neiist-dev/neiist-website/commit/d8ee7eafe63c68637051eb8d7817005b8ab3be17))
* **confirm-dialog:** new confirmation dialog to use in place of the ([d215733](https://github.com/neiist-dev/neiist-website/commit/d215733806a786d264e8e4c6597884f85e50f3a9))
* copiable public google calendar link ([b4df249](https://github.com/neiist-dev/neiist-website/commit/b4df2496d0864840bdfe83a844909411fb31cfea))
* corrected emails information and made campus an required field ([bb8b60b](https://github.com/neiist-dev/neiist-website/commit/bb8b60b186a1330e8a4bcb49e476083645f8c793))
* **cron:** use a next cron job to auto cancel any order that is still pending 72h after it was created ([cacc02e](https://github.com/neiist-dev/neiist-website/commit/cacc02e43a750c6d837ef8fd76acc565eb10c1e0))
* **database:** shema store user data and retriving ([1193af0](https://github.com/neiist-dev/neiist-website/commit/1193af0207a207f5d862058b325710ed0715d53d))
* **db:** allow products to be deleted and trigger to update products of old orders ([bca1752](https://github.com/neiist-dev/neiist-website/commit/bca175262039a855834a1697eedaa18e4abc7169))
* **db:** database backend users, admin, members and collab ([494439b](https://github.com/neiist-dev/neiist-website/commit/494439b232fe130364080227c5b79282ba878b36))
* **db:** normalize database to 3NF/BCNF all functions updated to send data in a trasnparent way to the application ([c761de4](https://github.com/neiist-dev/neiist-website/commit/c761de418163e7eea9d28ac14f72739e298dd209))
* **deploy:** add deploy actions ([28ccfd6](https://github.com/neiist-dev/neiist-website/commit/28ccfd6d64754cc8e5452c431a1ba29d45105cf3))
* **deploy:** add deploy scripts ([6dc84c0](https://github.com/neiist-dev/neiist-website/commit/6dc84c052f78005f10b954d15d9330cbb6c324af))
* **deploy:** add staging deployment step to GitHub Actions workflow ([3fabb54](https://github.com/neiist-dev/neiist-website/commit/3fabb5470e753d0c4f989039cace121f03877b5c))
* dinner page layout, styles, and content ([4c06489](https://github.com/neiist-dev/neiist-website/commit/4c06489ef3a6f894327c13221a181e4380518c40))
* **email-verification:** Use nodemailer to send a confirmation when a user sets a secondary email. Confirmation page and email template. Api route to confirm and send magic link email. ([ce7b07d](https://github.com/neiist-dev/neiist-website/commit/ce7b07d24a46be7ef60c6462be40aaa30cf20d23))
* **events-activities:** store evenst/activities data on db, admin page for managment. Moved events images to public folder. ([3ac708e](https://github.com/neiist-dev/neiist-website/commit/3ac708e9912aaaae4a9bdfb08e29d71b1d8c65f8))
* **eventsDetails:** description with support for web links ([7a45740](https://github.com/neiist-dev/neiist-website/commit/7a4574006d0ae9581255268e5839f1b7a582663e))
* flyout dropdown menu for choosing the products varient ([331b5b9](https://github.com/neiist-dev/neiist-website/commit/331b5b9e7075050d7431b404672c9102e854dcd2))
* **footer:** add YouTube icon link to footer social icons ([c38adfe](https://github.com/neiist-dev/neiist-website/commit/c38adfeabf98f82f1d5bfca5edaa590b542dcdc5))
* **footer:** implement responsive footer ([109cf20](https://github.com/neiist-dev/neiist-website/commit/109cf20a2ea3b95a447acd989dd252c7d17b7294))
* Google Calendar integration with Notion using service account ([e412482](https://github.com/neiist-dev/neiist-website/commit/e412482927b59d766f7b2abbfe8173400f537790))
* **Hero:** new homepage hero ([c754663](https://github.com/neiist-dev/neiist-website/commit/c7546634a89fa46a65f089bdc13fef7e5928957e))
* Highlight all coordinator cards. ([e14d690](https://github.com/neiist-dev/neiist-website/commit/e14d69019e0eb7d60a587df8c902964494f28138))
* **homepage:** add sweats layout constest to activities section ([#423](https://github.com/neiist-dev/neiist-website/issues/423)) ([87256de](https://github.com/neiist-dev/neiist-website/commit/87256dec060210481226664f8034bc470e808376))
* **homepage:** SINFO and Partnerships styled +  Activities component (not styled) ([fedb9f3](https://github.com/neiist-dev/neiist-website/commit/fedb9f322e8fe75d6d0ca29c095c7e14dcfbf523))
* **homepage:** update partnership section homepage ([00f4986](https://github.com/neiist-dev/neiist-website/commit/00f4986666d4a0f5c72f7dd82f2eb3c4b565592c))
* ical feed from notion api, direct link on profile to add to google calendar ([6ef2387](https://github.com/neiist-dev/neiist-website/commit/6ef2387b0b05e0bb07ed6e1c5e94b9bf90c57875))
* implement better search logic in MembershipsSearchList ([43d7768](https://github.com/neiist-dev/neiist-website/commit/43d776850581a942812a2f55bccad93e035afcf2))
* implement better search logic in OrdersTable ([3ec68b0](https://github.com/neiist-dev/neiist-website/commit/3ec68b05b9fa7845b649ad09125d29f0172f0013))
* implemented a better search logic in PhotoTeamMembers ([6f2939f](https://github.com/neiist-dev/neiist-website/commit/6f2939f8f016b2eb87292922371e9f4a41f0417d))
* improve search logic in UsersSearchList ([bf36cf3](https://github.com/neiist-dev/neiist-website/commit/bf36cf33fb3efbb914c906a9f2f89e6a666e32ae))
* JoinUs component for the about us ([83c5b36](https://github.com/neiist-dev/neiist-website/commit/83c5b360b389090703f8eae90445a39ee1a69d49))
* jwt for user data signing and verification ([3489377](https://github.com/neiist-dev/neiist-website/commit/3489377a4d533eaa4178cef65525dd2cae73bfcf))
* LICENSE ([f9ebb7d](https://github.com/neiist-dev/neiist-website/commit/f9ebb7dbd36e80f392664d5d4bc8c5066e6c1996))
* **management:** separate admin pages into two one to manage users and members other to manage the departments strutures ([afa45e8](https://github.com/neiist-dev/neiist-website/commit/afa45e8162872ae678a1ceb3e2fd4ce749d611b1))
* **management:** teams and user management api routes added. Fixed a small issue with permission and user roles on the api routes and middleware. ([3a15d09](https://github.com/neiist-dev/neiist-website/commit/3a15d09640ce1e066f7aebced759330ba2e0d091))
* mbway for jantar de curso (update emails and payment pages). New util to select the mbway number from a list ([3ab3e25](https://github.com/neiist-dev/neiist-website/commit/3ab3e25b51e0531e98125ac3cf6271f0390d72a9))
* my orders page + order management page + create new orders from managment page ([6d3aad8](https://github.com/neiist-dev/neiist-website/commit/6d3aad88dfaf87dc917c443d47b5717e8beabc98))
* my orders page with filters ([8dad2a8](https://github.com/neiist-dev/neiist-website/commit/8dad2a8ebf524fc388a3f0fe4e4997e48c82bc30))
* navbar menu animations + refactor and new css variable names ([f433f59](https://github.com/neiist-dev/neiist-website/commit/f433f59c67734f2748867213f7c750db793b3e06))
* **navbar:** all mobile menus working and srcoll sticky ([50d437a](https://github.com/neiist-dev/neiist-website/commit/50d437ad11be7b5c49b08ae11f6d2bad778dea9d))
* **navbar:** new color scheme and layout ([10e9f81](https://github.com/neiist-dev/neiist-website/commit/10e9f8176f805ed4a058a6c253b0d0df7c8c6d77))
* **navbar:** new navbar design ([cd1e186](https://github.com/neiist-dev/neiist-website/commit/cd1e1867e16209d9e33fd9d74ae5c9e9fa0412fe))
* **navbar:** User profile menu refactor. ([3c1cb61](https://github.com/neiist-dev/neiist-website/commit/3c1cb61669cd13faf2641ce8676c30231402b032))
* new cvBank api using google service account and in-memory cache ([89a921e](https://github.com/neiist-dev/neiist-website/commit/89a921e2ce635c53763e2ab7a50433c316e25829))
* new filters ui/ux with filters per data column and dedicated mobile ui for filters ([16501b2](https://github.com/neiist-dev/neiist-website/commit/16501b225f2c859282b197ee88d3d50a7e8dac53)), closes [#621](https://github.com/neiist-dev/neiist-website/issues/621)
* new fuzzy search paraments ([6820b8d](https://github.com/neiist-dev/neiist-website/commit/6820b8d55e37c6af61f63ec119e9a392ab130742))
* new middleware + api's for updated db structure ([e09bade](https://github.com/neiist-dev/neiist-website/commit/e09bade9a454e7abe46011e982d08b822505f216))
* new Profile Page design and CV-Bank ([2bf8869](https://github.com/neiist-dev/neiist-website/commit/2bf8869cf68022d8c8388ee16a8c9a1b0f216c51))
* new styling calendar component ([e6c9566](https://github.com/neiist-dev/neiist-website/commit/e6c956659df63450f5bdbd554a6f6c2bea4d03ac))
* new unified user roles checks ([b3d8c30](https://github.com/neiist-dev/neiist-website/commit/b3d8c306f093e5a6509f0ec46410b038db16b9ab))
* next-js rewrite initial commit ([b1ff579](https://github.com/neiist-dev/neiist-website/commit/b1ff5792b55b4ebee8bf92957bb03bd45ca344db))
* order details manager overlay ([5a9bc0c](https://github.com/neiist-dev/neiist-website/commit/5a9bc0ce5696ca34ca8b9009826572492442fc27))
* order notes editing ([e0112b1](https://github.com/neiist-dev/neiist-website/commit/e0112b13a227792ff7b1273ab0f8848034011aca)), closes [#626](https://github.com/neiist-dev/neiist-website/issues/626)
* orders management page with filters for status and search ([2a1eb5a](https://github.com/neiist-dev/neiist-website/commit/2a1eb5a69b70527132c717107fa5cf89fa07984e))
* **orders:** add detailed order fetching and update orders page component ([1857d76](https://github.com/neiist-dev/neiist-website/commit/1857d76ba4b21bb9d2260ce981cf085476ebea0f))
* **orders:** admin can override stock or order deadline when adding ([4a30c0e](https://github.com/neiist-dev/neiist-website/commit/4a30c0e67c85be217431124e1c3098ce21fab4c0))
* **orders:** choose google account before opening gmail. ([c8fd469](https://github.com/neiist-dev/neiist-website/commit/c8fd469298c8da39257ba58f381073bba231c75c))
* **orders:** optimize order fetching with improved error handling and update dependencies in AllOrdersPage and SearchOrders components ([907311a](https://github.com/neiist-dev/neiist-website/commit/907311ad3a10bc1b527d936eca1691c19160d449))
* **orders:** update order details modal and search orders component for improved functionality ([1817aec](https://github.com/neiist-dev/neiist-website/commit/1817aecba907580ac924ccb18c0ac227a79c332d))
* **photo-upload:** upload custom photos and cache/save fenix photos. ([a3a1eac](https://github.com/neiist-dev/neiist-website/commit/a3a1eacfdb21fe349366e8de1755d90b9c3d402d))
* **photo:** new page for photo coordinator to change photos for all members. ([7c74f38](https://github.com/neiist-dev/neiist-website/commit/7c74f38e18eb5cdcff61302cca13846b2b91c164))
* **photos:** admins can set custom photos for the users. ([756ab67](https://github.com/neiist-dev/neiist-website/commit/756ab67cb0f16d0b2e3c7596e219ad9553ef9ef9))
* **pre-commit:** setup pre-commit hooks with husky ([ab98d15](https://github.com/neiist-dev/neiist-website/commit/ab98d15a5b5232f733abeca56350b84a666d388e))
* **product detail:** add expandable Size Guide and Quality Guarantee sections ([a272898](https://github.com/neiist-dev/neiist-website/commit/a272898d06d30d5bd56cf618d0f2314c7e4c5c78))
* **product-detail:** UI improvements, spacing fixes and variant selector update ([d37ff6b](https://github.com/neiist-dev/neiist-website/commit/d37ff6b3328e4227cf0683745f7af50f09450442))
* **ProductDetail:** add markdown redering format support ([47553d4](https://github.com/neiist-dev/neiist-website/commit/47553d43c6f841ed5fc7db16af32e98909e77e07))
* **profile-page:** User profile page with prefered contact method. ([5196272](https://github.com/neiist-dev/neiist-website/commit/5196272d1e654677717cf54700e387316234fe1e))
* **profile:** refactor profile page ([5df73f1](https://github.com/neiist-dev/neiist-website/commit/5df73f1ce903493428c157965bba78d31237eee2))
* **profile:** wip profile page ([7c8a2e1](https://github.com/neiist-dev/neiist-website/commit/7c8a2e1ef4ab30d9ddcf3e14f598acbefec07607))
* pull_request_template.md ([1fb08b1](https://github.com/neiist-dev/neiist-website/commit/1fb08b1c08b0eda5894a69099cbefc704e1799fa))
* **refactor:** refactor code of admin and collaborator managemnt pages. ([764f0aa](https://github.com/neiist-dev/neiist-website/commit/764f0aacc562876fd6c0dac0680b623c9d406236))
* rewrite backend in typescript ([#450](https://github.com/neiist-dev/neiist-website/issues/450)) ([960a9b9](https://github.com/neiist-dev/neiist-website/commit/960a9b96aab7be77a388cba7b77d1be9d6434847))
* rollback to old cvbank api (service account on personal doesnt have storage write access) ([5ca890e](https://github.com/neiist-dev/neiist-website/commit/5ca890e6beba86c8f8c4028c53fd377ed95cabfa))
* SECURITY.md ([d33f17c](https://github.com/neiist-dev/neiist-website/commit/d33f17ce4b28c355406feb5102f6d889cc9add6f))
* **security:** add rate limiting and CSP headers ([58b86d1](https://github.com/neiist-dev/neiist-website/commit/58b86d1771fc5a7b01f4642f2e9717915c15b863))
* send email to selected users ([1d9bade](https://github.com/neiist-dev/neiist-website/commit/1d9bade7a9311693a48c6880203d122c38bfa5b1))
* **setup script:** add a setup script to create the dev env ([9ecd024](https://github.com/neiist-dev/neiist-website/commit/9ecd024dac47168183b00d75f9a917526833e264))
* shop categories, product varients and images. Create, edit, and remove products variants and stocks. Updated postgres db init.sql ([e4c2c36](https://github.com/neiist-dev/neiist-website/commit/e4c2c360ceff2ef711ed98fcea31ec62940938b0))
* shop product cards with thumbnails for all colors or variants of the product. Shop Product management with creation of variants like color and size (one product multiple colors and sizes) ([4213376](https://github.com/neiist-dev/neiist-website/commit/42133765202c426163c487c29b7621bfe90b4ef5))
* **shop:** add sumup readers management and pos payment flow(send payment to physical tpa) ([395f99b](https://github.com/neiist-dev/neiist-website/commit/395f99b202e47bfc24b402f2d56a3ea67f1c5625))
* **shop:** main shop page and data types ([c7644bc](https://github.com/neiist-dev/neiist-website/commit/c7644bc8ebc4accb6128362d5bb210c365886dc5))
* **shop:** new product management page complete ([8a13ef7](https://github.com/neiist-dev/neiist-website/commit/8a13ef7f60550090372e5ed8ed1148fe1ead7767))
* **shop:** new shop homepage layout and product details page ([3b1d083](https://github.com/neiist-dev/neiist-website/commit/3b1d0836d509ce668101619887d088860a49eca1))
* **shop:** products management page (css wip) no image upload ([1be4ac1](https://github.com/neiist-dev/neiist-website/commit/1be4ac10d8677739d68bdf3b7814d9a0c13a1589))
* **shop:** special categories that override some specific flows on the shop experience ("Jantar de Curso" e "Churrasco") ([1eda52a](https://github.com/neiist-dev/neiist-website/commit/1eda52a3a829ff55c00d4b598fb0355eb1224c48))
* **shop:** sql tables and functions in 3NF. Data types for shop products and orders. DB init file updated to have sample products. ([d3fbcda](https://github.com/neiist-dev/neiist-website/commit/d3fbcda0e836d045c60639bb0f0e8df85f4ac207))
* **shop:** stock and order deadline enforced in sql (custom execptions). Updated api routes and frontend to reflect this changes. Shop open but products are displayed but cannot be bought. ([a09c238](https://github.com/neiist-dev/neiist-website/commit/a09c238760a84982464f472074c0baead4adf736))
* show orders notes on the order details overlay ([4b758c1](https://github.com/neiist-dev/neiist-website/commit/4b758c11c9d6b99556feaae53fa70808508028e7))
* SumUp integration with iframe widget ([af42694](https://github.com/neiist-dev/neiist-website/commit/af42694d42e59df7ddcf918f6f0a45cb00bb1a4f))
* sweats design contest banner and submissions google drive api ([bcb00ef](https://github.com/neiist-dev/neiist-website/commit/bcb00ef3c2c3ae191f4d127e6e9d99ccbd724c75))
* sweats design contest ended (remove from homepage, disable api) ([feb864d](https://github.com/neiist-dev/neiist-website/commit/feb864d4ae97a173aa4c78fca732f3167c38e32b))
* **team-management:** new coordinator team management page to manage ([cde20a4](https://github.com/neiist-dev/neiist-website/commit/cde20a46ae7edb32d648fc54bd3033debdaeac3e))
* the cool student now loops arround, we can never leave tecnico ([b5090af](https://github.com/neiist-dev/neiist-website/commit/b5090af2476344f339a13d147d0c4879a222fe2c)), closes [#600](https://github.com/neiist-dev/neiist-website/issues/600)
* **theme:** implemented dark mode using next-themes defaults ([5f604a5](https://github.com/neiist-dev/neiist-website/commit/5f604a58bcdc34e80d040a2fb4a82e704010a024))
* **themeToggle:** fixed animation and icon ([3cf4645](https://github.com/neiist-dev/neiist-website/commit/3cf4645c000bc5029a5e25fae1667574001c381f))
* **unauthorized:** new unauthorized access page ([85d6391](https://github.com/neiist-dev/neiist-website/commit/85d639159200373715efed5f7e0910a1dc8622cb))
* **UserContext:** save user context after login ([90fe9e0](https://github.com/neiist-dev/neiist-website/commit/90fe9e0aba9f79da163e5017c3dda726a57e5aeb))
* yarn script using changeset package for automatic versioning and changelog generation ([ad60c90](https://github.com/neiist-dev/neiist-website/commit/ad60c909d6ee8bf751ee8f812f1c097a94432e52))


### Bug Fixes

* (activitities): carroussell now only stops autoplay on hover. On db name of events needs to be unique ([2608645](https://github.com/neiist-dev/neiist-website/commit/2608645b30e0ca8aa8cdf147cbbdbc9b03852f08))
* about us page academic year logic and showing old deactivated departments. ([bfc8dcd](https://github.com/neiist-dev/neiist-website/commit/bfc8dcd46343b72359d280f73730fb8c5fcf5601))
* academic year and memberships filter on about us page ([5e6fd1a](https://github.com/neiist-dev/neiist-website/commit/5e6fd1a06871e5d2ddd66dba90679a369661ee34))
* activities and hero scalling ([32061d3](https://github.com/neiist-dev/neiist-website/commit/32061d3f0e7f81623ac57942f5fca2088feae084))
* activities carroussell no data on the db ([55a8524](https://github.com/neiist-dev/neiist-website/commit/55a8524738cba630585e3ddd7f79be4d6521900c))
* add and remove functions teams and admin bodies ([49fa4a0](https://github.com/neiist-dev/neiist-website/commit/49fa4a04af3039cce95847dd2f82d2c383996a30))
* add cart item counter ([71637eb](https://github.com/neiist-dev/neiist-website/commit/71637ebcd5e371bb2dcd24bdad1bfd153601b1fd))
* add more than six variants, use of db ids and random ids ([a2530b2](https://github.com/neiist-dev/neiist-website/commit/a2530b2bf86d471c69ba59e642a5353bc362595a))
* add product image routes to local patterns ([6e06a95](https://github.com/neiist-dev/neiist-website/commit/6e06a95e3ab1daf5e9857eb8302368ff5e369559))
* admin bodies doesn't have a descprition, team descprition is required, active and inactive filters now filter the data correctly ([0758673](https://github.com/neiist-dev/neiist-website/commit/07586733e420316c4aba90df08298b4b7985fc62))
* **api-admin:** fixes to permissions and data type on the admin api functions and database access. ([9ebc0cd](https://github.com/neiist-dev/neiist-website/commit/9ebc0cd178277358693bb58f244cfed0a990da20))
* **auth:** callback/lougout route use env variable instead of request ([768b1d0](https://github.com/neiist-dev/neiist-website/commit/768b1d0a2ec7614618a37c9150e3927eebdb714c))
* auto expand notes on modal open when notes exist ([0882504](https://github.com/neiist-dev/neiist-website/commit/08825048f11a38659123cb489d7892cec573a4e0))
* Better type safety on user data from db. ([17b4e14](https://github.com/neiist-dev/neiist-website/commit/17b4e149e308aebdc616a67bc67cd8912c451263))
* **calendar-rate:** adjust google calendar api rate limit ([5b4b08e](https://github.com/neiist-dev/neiist-website/commit/5b4b08eafd0d80f90ff90e1cc6de596f97d3aa05))
* **calendar:** service account json parsing permissions ([4b43fe5](https://github.com/neiist-dev/neiist-website/commit/4b43fe5e6eb9b157633ef1b7d94c7ccafa0efbc9))
* callback fenix api ([11ae5b1](https://github.com/neiist-dev/neiist-website/commit/11ae5b17ca6745763855ce6143440c6675ede341))
* CartItem data type for ShopContext and Cart component. ([8b56788](https://github.com/neiist-dev/neiist-website/commit/8b5678867a23ecf11786d3bdc5c78641526f6c05))
* **cart:** show price and "remove button" for products without variants ([1e9ddd0](https://github.com/neiist-dev/neiist-website/commit/1e9ddd04009076512606eda55407c87eccc186ea))
* categories edting and creation on product form and categories view and save on cart ([acd7231](https://github.com/neiist-dev/neiist-website/commit/acd72310f55b6222dcfe7ac7d86c7121f0d1b7aa))
* **CollabCard:** multiple coordinators one team ([b44ad9b](https://github.com/neiist-dev/neiist-website/commit/b44ad9bf16301efd5ad7ba107d969ed3f28813a8))
* correct route handling for all requests in server.js ([c0d08f1](https://github.com/neiist-dev/neiist-website/commit/c0d08f1ca8eee1f0db356f5936ce39fa497e6f3d))
* correct static file paths for frontend and images ([f6d73e9](https://github.com/neiist-dev/neiist-website/commit/f6d73e9c28d8469267df585afdbcfee31ee6ebbd))
* corrected small errors in setup docs and scripts ([34f9f3a](https://github.com/neiist-dev/neiist-website/commit/34f9f3a619516ec659b6081f97a6c80de6d996ae))
* correctly format pdf cv download ([43ee79a](https://github.com/neiist-dev/neiist-website/commit/43ee79ae7e97d71b74531228c4e3b2abbe85402c))
* **datetime:** fix rendering of data and time ([7a04034](https://github.com/neiist-dev/neiist-website/commit/7a0403490ff8a99154726a2065d56ed637facd89))
* db schema sql ids ([6c4b93a](https://github.com/neiist-dev/neiist-website/commit/6c4b93a796953572ccddf04b6b359dc896791299))
* **db:** remove duplicated functions ([c6ae32a](https://github.com/neiist-dev/neiist-website/commit/c6ae32a6b5025e6fbf0b56a1ac78900a5f004185))
* **db:** sql add_user function missing DEFAULT NULL for p_github and p_linkedin ([c002b16](https://github.com/neiist-dev/neiist-website/commit/c002b1675803875f49211d2bcce9f95e87e089ea))
* department managment requirement to add at least one role when creating a new one. ([927b43d](https://github.com/neiist-dev/neiist-website/commit/927b43d1de4a2476b1bfe5a35a0c2456b5e19422))
* deploy actions ([367e291](https://github.com/neiist-dev/neiist-website/commit/367e291d5d629f817e154a8220cc4c642234a381))
* **deploy:** correct nvm path ([4aa8122](https://github.com/neiist-dev/neiist-website/commit/4aa8122c9fa5a4c5febf28422fb3ab1f90eb0872))
* **deps:** update dependency axios to v1.10.0 ([#497](https://github.com/neiist-dev/neiist-website/issues/497)) ([181138a](https://github.com/neiist-dev/neiist-website/commit/181138acc6af10b06b61456d354dddd2396c16a0))
* **deps:** update dependency axios to v1.11.0 [security] ([#526](https://github.com/neiist-dev/neiist-website/issues/526)) ([31c8820](https://github.com/neiist-dev/neiist-website/commit/31c88201c97359f6534d54e00fd454c78685b4ca))
* **deps:** update dependency axios to v1.12.0 [security] ([#559](https://github.com/neiist-dev/neiist-website/issues/559)) ([7f1e5b4](https://github.com/neiist-dev/neiist-website/commit/7f1e5b4eb00da4f1ee1e36b7fa46fce034c1560c))
* **deps:** update dependency axios to v1.12.2 ([#561](https://github.com/neiist-dev/neiist-website/issues/561)) ([623de41](https://github.com/neiist-dev/neiist-website/commit/623de41a800254be7498973208b0971eb61da64c))
* **deps:** update dependency axios to v1.7.9 ([#386](https://github.com/neiist-dev/neiist-website/issues/386)) ([c7e3623](https://github.com/neiist-dev/neiist-website/commit/c7e3623420d76e1a85c05371a78892e9512503fa))
* **deps:** update dependency axios to v1.8.2 [security] ([#414](https://github.com/neiist-dev/neiist-website/issues/414)) ([f005e0c](https://github.com/neiist-dev/neiist-website/commit/f005e0c1c35a31f5227bac0959086802b9ad8c47))
* **deps:** update dependency axios to v1.8.4 ([#416](https://github.com/neiist-dev/neiist-website/issues/416)) ([06ea283](https://github.com/neiist-dev/neiist-website/commit/06ea283cb818022b4696cd0f2d813e6ad50d429f))
* **deps:** update dependency axios to v1.9.0 ([9f240e6](https://github.com/neiist-dev/neiist-website/commit/9f240e638c90c480a339c1575693f5dde1e6afb7))
* **deps:** update dependency bootstrap to v5.3.5 ([cd089e3](https://github.com/neiist-dev/neiist-website/commit/cd089e397a109dc2fdcf90fbae6276fa65bd24cf))
* **deps:** update dependency bootstrap to v5.3.7 ([#484](https://github.com/neiist-dev/neiist-website/issues/484)) ([7e8de79](https://github.com/neiist-dev/neiist-website/commit/7e8de79f82ff7d269cf473913b8943ecca1ceb37))
* **deps:** update dependency bootstrap to v5.3.8 ([#553](https://github.com/neiist-dev/neiist-website/issues/553)) ([51b30a5](https://github.com/neiist-dev/neiist-website/commit/51b30a51be4db23e517c145870781eeaec0f57c9))
* **deps:** update dependency dotenv to v16.4.7 ([#390](https://github.com/neiist-dev/neiist-website/issues/390)) ([1a2e85c](https://github.com/neiist-dev/neiist-website/commit/1a2e85c2db4447111e162a31bea2d14e36a19b36))
* **deps:** update dependency dotenv to v16.5.0 ([fcce288](https://github.com/neiist-dev/neiist-website/commit/fcce288810ba49e35b969e3451c2f1877df9c8a1))
* **deps:** update dependency dotenv to v17 ([#504](https://github.com/neiist-dev/neiist-website/issues/504)) ([159e857](https://github.com/neiist-dev/neiist-website/commit/159e85787dfb6514fd898ce15316df99bfaae53b))
* **deps:** update dependency dotenv to v17.0.1 ([#505](https://github.com/neiist-dev/neiist-website/issues/505)) ([33cca2b](https://github.com/neiist-dev/neiist-website/commit/33cca2b6bdc25bbe0a12829506347c20cfa64b90))
* **deps:** update dependency dotenv to v17.2.0 ([#509](https://github.com/neiist-dev/neiist-website/issues/509)) ([6ded998](https://github.com/neiist-dev/neiist-website/commit/6ded998e6ed919544d04fe08eeb1b47e9c753cb0))
* **deps:** update dependency dotenv to v17.2.1 ([#529](https://github.com/neiist-dev/neiist-website/issues/529)) ([399e2e9](https://github.com/neiist-dev/neiist-website/commit/399e2e9a6501be7c337a0cea4d8755d80a3068d5))
* **deps:** update dependency dotenv to v17.2.2 ([#555](https://github.com/neiist-dev/neiist-website/issues/555)) ([dc66fc9](https://github.com/neiist-dev/neiist-website/commit/dc66fc97345ee4e3b5ff50219c6c301e8d9a84d5))
* **deps:** update dependency express to v4.21.1 ([#367](https://github.com/neiist-dev/neiist-website/issues/367)) ([6249f8e](https://github.com/neiist-dev/neiist-website/commit/6249f8eb1b1b219e92889b9ef8578365ae8852f7))
* **deps:** update dependency express to v4.21.2 ([#396](https://github.com/neiist-dev/neiist-website/issues/396)) ([a33b5ff](https://github.com/neiist-dev/neiist-website/commit/a33b5fffe4e308dff8c68ccf783e98b83df09ce7))
* **deps:** update dependency express to v5 ([0eaca61](https://github.com/neiist-dev/neiist-website/commit/0eaca61b616028f2b540bfa202e5e063c3110982))
* **deps:** update dependency express-fileupload to v1.5.1 ([#333](https://github.com/neiist-dev/neiist-website/issues/333)) ([9702eed](https://github.com/neiist-dev/neiist-website/commit/9702eed3563ad4eb38501457d3527b856b576419))
* **deps:** update dependency express-fileupload to v1.5.2 ([#507](https://github.com/neiist-dev/neiist-website/issues/507)) ([858cfd2](https://github.com/neiist-dev/neiist-website/commit/858cfd2ad3ac77280f41eaee983fe24d16f1e71c))
* **deps:** update dependency express-session to v1.18.2 ([#517](https://github.com/neiist-dev/neiist-website/issues/517)) ([72a8c38](https://github.com/neiist-dev/neiist-website/commit/72a8c38899435af9cf4ca6bddf91f333209d731b))
* **deps:** update dependency html-react-parser to v5.1.16 ([#336](https://github.com/neiist-dev/neiist-website/issues/336)) ([fd8bbf6](https://github.com/neiist-dev/neiist-website/commit/fd8bbf67e9940b1f5056b90edb1d44de08893bda))
* **deps:** update dependency html-react-parser to v5.1.18 ([#364](https://github.com/neiist-dev/neiist-website/issues/364)) ([9b24030](https://github.com/neiist-dev/neiist-website/commit/9b240304d26ad0daa1c15ee9526ce47ef6d1bb4b))
* **deps:** update dependency html-react-parser to v5.2.2 ([#393](https://github.com/neiist-dev/neiist-website/issues/393)) ([dd0d9d6](https://github.com/neiist-dev/neiist-website/commit/dd0d9d641ade03aa22a417dd42d18bbec8ff0842))
* **deps:** update dependency html-react-parser to v5.2.3 ([7ed08ef](https://github.com/neiist-dev/neiist-website/commit/7ed08ef71b8a158661232faa887060e41c3141b5))
* **deps:** update dependency html-react-parser to v5.2.5 ([4950fac](https://github.com/neiist-dev/neiist-website/commit/4950facd31515031ed3ae50e4f2791c023a4d441))
* **deps:** update dependency html-react-parser to v5.2.6 ([#520](https://github.com/neiist-dev/neiist-website/issues/520)) ([c09afec](https://github.com/neiist-dev/neiist-website/commit/c09afec89e50bc692968421e092eec0a9c509c6d))
* **deps:** update dependency htmlparser2 to v10 ([#402](https://github.com/neiist-dev/neiist-website/issues/402)) ([8afb428](https://github.com/neiist-dev/neiist-website/commit/8afb428e6c60dc5c8d37f04638cb621dbeb4c007))
* **deps:** update dependency morgan to v1.10.1 ([#518](https://github.com/neiist-dev/neiist-website/issues/518)) ([d5c7493](https://github.com/neiist-dev/neiist-website/commit/d5c74937af0959dd281f4bf8fdff45ee016a4d4c))
* **deps:** update dependency natural to v6.12.0 ([#293](https://github.com/neiist-dev/neiist-website/issues/293)) ([6e660e0](https://github.com/neiist-dev/neiist-website/commit/6e660e0ca69036e9c7e62dcda2eed7cff604ce45))
* **deps:** update dependency natural to v8 ([#349](https://github.com/neiist-dev/neiist-website/issues/349)) ([f76a016](https://github.com/neiist-dev/neiist-website/commit/f76a0165b302450dc5adc7939bf99ef73725b4f2))
* **deps:** update dependency natural to v8.1.0 ([#499](https://github.com/neiist-dev/neiist-website/issues/499)) ([bf03a37](https://github.com/neiist-dev/neiist-website/commit/bf03a37185813e9561c7ef0b471bb5cedc73d9c7))
* **deps:** update dependency pg to v8.13.0 ([#354](https://github.com/neiist-dev/neiist-website/issues/354)) ([d59066b](https://github.com/neiist-dev/neiist-website/commit/d59066b524ce4e9fb30cecfb0e5891f20e88cc60))
* **deps:** update dependency pg to v8.13.1 ([#374](https://github.com/neiist-dev/neiist-website/issues/374)) ([4559c7a](https://github.com/neiist-dev/neiist-website/commit/4559c7abb8c0529e132568ef232194ff2b0cb05b))
* **deps:** update dependency pg to v8.14.1 ([#410](https://github.com/neiist-dev/neiist-website/issues/410)) ([bbb0a1d](https://github.com/neiist-dev/neiist-website/commit/bbb0a1db84a6f77ab018de01275be36c8c47d1e0))
* **deps:** update dependency pg to v8.15.6 ([fb5952e](https://github.com/neiist-dev/neiist-website/commit/fb5952e1c2c331ce44e4794c6204c71fd374d49a))
* **deps:** update dependency pg to v8.16.3 ([#500](https://github.com/neiist-dev/neiist-website/issues/500)) ([582eca5](https://github.com/neiist-dev/neiist-website/commit/582eca5e3584a0eff19d81c2e7b9acab09cc047e))
* **deps:** update dependency react-bootstrap to v2.10.10 ([093254a](https://github.com/neiist-dev/neiist-website/commit/093254a37e7b650fd992b3cc2360fa1b6e5e1c05))
* **deps:** update dependency react-bootstrap to v2.10.5 ([#361](https://github.com/neiist-dev/neiist-website/issues/361)) ([b262a96](https://github.com/neiist-dev/neiist-website/commit/b262a9612c1c1c9e1ab6117f4c94e844df2acb60))
* **deps:** update dependency react-bootstrap to v2.10.5 ([#361](https://github.com/neiist-dev/neiist-website/issues/361)) ([3c3372c](https://github.com/neiist-dev/neiist-website/commit/3c3372c201c104a943c5a755af59aa243481dd94))
* **deps:** update dependency react-bootstrap to v2.10.7 ([#385](https://github.com/neiist-dev/neiist-website/issues/385)) ([e0fe1b7](https://github.com/neiist-dev/neiist-website/commit/e0fe1b70f4df2be2f08119844bc8a332016c62cb))
* **deps:** update dependency react-bootstrap to v2.10.9 ([#405](https://github.com/neiist-dev/neiist-website/issues/405)) ([92480c3](https://github.com/neiist-dev/neiist-website/commit/92480c38c4a7ad5404cb3ffd451b4714830c7f44))
* **deps:** update dependency react-icons to v5.4.0 ([#391](https://github.com/neiist-dev/neiist-website/issues/391)) ([6969fb6](https://github.com/neiist-dev/neiist-website/commit/6969fb6906dc9b0d0ebd6ea40749251f3dda7ade))
* **deps:** update dependency react-icons to v5.5.0 ([#411](https://github.com/neiist-dev/neiist-website/issues/411)) ([a240878](https://github.com/neiist-dev/neiist-website/commit/a2408786d24b80736438d736ba02b45a80effd1a))
* **deps:** update dependency react-multi-carousel to v2.8.6 ([#452](https://github.com/neiist-dev/neiist-website/issues/452)) ([d8e095d](https://github.com/neiist-dev/neiist-website/commit/d8e095d1ef51ed37eddc10c8c297a862baa2bf57))
* **deps:** update dependency react-router-dom to v6.27.0 ([#368](https://github.com/neiist-dev/neiist-website/issues/368)) ([bd0f59d](https://github.com/neiist-dev/neiist-website/commit/bd0f59dc9ad49f1747600c04f6797fc7bd62842e))
* **deps:** update dependency react-router-dom to v6.30.0 ([#378](https://github.com/neiist-dev/neiist-website/issues/378)) ([97637b6](https://github.com/neiist-dev/neiist-website/commit/97637b64f964f9f4711c9926fc45e8e53dd6da6d))
* **deps:** update dependency react-router-dom to v7 ([#418](https://github.com/neiist-dev/neiist-website/issues/418)) ([055f58b](https://github.com/neiist-dev/neiist-website/commit/055f58b8872db6d0711e5259102b7e77ae88113c))
* **deps:** update dependency react-router-dom to v7.5.0 ([53c94d6](https://github.com/neiist-dev/neiist-website/commit/53c94d616402f765ea2e9e85ef78cf5c372d829d))
* **deps:** update dependency react-router-dom to v7.5.1 ([129124c](https://github.com/neiist-dev/neiist-website/commit/129124c2fa1edb185536326ab26b47ed88f42c97))
* **deps:** update dependency react-router-dom to v7.5.2 ([fa8c2ec](https://github.com/neiist-dev/neiist-website/commit/fa8c2ec9dfaeac989a77fba8cdce09c07d9189c4))
* **deps:** update dependency react-router-dom to v7.6.3 ([#478](https://github.com/neiist-dev/neiist-website/issues/478)) ([40d56b2](https://github.com/neiist-dev/neiist-website/commit/40d56b20f414e82c89f25edf41e5f7c42df8989f))
* **deps:** update dependency react-router-dom to v7.7.0 ([#515](https://github.com/neiist-dev/neiist-website/issues/515)) ([f5a4725](https://github.com/neiist-dev/neiist-website/commit/f5a4725cbe8b3269bf516a5f0db0265bcee3b723))
* **deps:** update dependency react-router-dom to v7.7.1 ([#528](https://github.com/neiist-dev/neiist-website/issues/528)) ([6b946c4](https://github.com/neiist-dev/neiist-website/commit/6b946c4bbf5c7b174a986bf9a036f17d9445881c))
* **deps:** update dependency react-router-dom to v7.8.0 ([#542](https://github.com/neiist-dev/neiist-website/issues/542)) ([0b79103](https://github.com/neiist-dev/neiist-website/commit/0b79103caca3db46f0573d43f9812a559f8ce3ae))
* **deps:** update dependency react-router-dom to v7.9.1 ([#549](https://github.com/neiist-dev/neiist-website/issues/549)) ([2840cf6](https://github.com/neiist-dev/neiist-website/commit/2840cf65d8c31274870f4d96c565bb23f961d4fa))
* **deps:** update dependency react-select to v5.10.1 ([#406](https://github.com/neiist-dev/neiist-website/issues/406)) ([a5ee804](https://github.com/neiist-dev/neiist-website/commit/a5ee804fa5213ccc3e5940cabf1e3ad209e5bfb0))
* **deps:** update dependency react-select to v5.10.2 ([#512](https://github.com/neiist-dev/neiist-website/issues/512)) ([b88f1e2](https://github.com/neiist-dev/neiist-website/commit/b88f1e28bd051aeea1f0ed9d3ab91f72aefe341f))
* **deps:** update dependency react-select to v5.8.1 ([#356](https://github.com/neiist-dev/neiist-website/issues/356)) ([329e12f](https://github.com/neiist-dev/neiist-website/commit/329e12f7120753100b475323bafdd2fa9fa69435))
* **deps:** update dependency react-select to v5.9.0 ([#376](https://github.com/neiist-dev/neiist-website/issues/376)) ([2d3b599](https://github.com/neiist-dev/neiist-website/commit/2d3b5993a22d4065819dbf4b80d4c392c77ba474))
* **deps:** update mantine monorepo to v7.13.2 ([#359](https://github.com/neiist-dev/neiist-website/issues/359)) ([9a4958b](https://github.com/neiist-dev/neiist-website/commit/9a4958b481d47cdc65ead73dcb7d041b7aa1861d))
* **deps:** update mantine monorepo to v7.17.2 ([#401](https://github.com/neiist-dev/neiist-website/issues/401)) ([1530473](https://github.com/neiist-dev/neiist-website/commit/1530473ab66e36aa8d6a97df4bba48a5164c923b))
* **deps:** update mantine monorepo to v7.17.3 ([0458f53](https://github.com/neiist-dev/neiist-website/commit/0458f534ae644685a3d234a9fcb00db2e481b2f3))
* **deps:** update mantine monorepo to v7.17.4 ([3012216](https://github.com/neiist-dev/neiist-website/commit/301221673140c958a07a48d470b8fbb432cc664b))
* **deps:** update mantine monorepo to v8 ([#483](https://github.com/neiist-dev/neiist-website/issues/483)) ([6573447](https://github.com/neiist-dev/neiist-website/commit/6573447459d67eb62791a8bad74bde3ff055ed85))
* **deps:** update mantine monorepo to v8.1.2 ([#501](https://github.com/neiist-dev/neiist-website/issues/501)) ([05382d2](https://github.com/neiist-dev/neiist-website/commit/05382d23cfa858c8af4232f83c7af96bdf9ccde6))
* **deps:** update mantine monorepo to v8.1.3 ([#508](https://github.com/neiist-dev/neiist-website/issues/508)) ([1c916f6](https://github.com/neiist-dev/neiist-website/commit/1c916f6e5fe110f0811fb4c498fd2237bd780052))
* **deps:** update mantine monorepo to v8.2.1 ([#522](https://github.com/neiist-dev/neiist-website/issues/522)) ([ef68d08](https://github.com/neiist-dev/neiist-website/commit/ef68d084a4c53a7998b21f06b3b8ed8dd06f5517))
* **deps:** update mantine monorepo to v8.2.2 ([#535](https://github.com/neiist-dev/neiist-website/issues/535)) ([64c29f6](https://github.com/neiist-dev/neiist-website/commit/64c29f618f913a9651bb7e05cc20623dce0cffe8))
* **deps:** update mantine monorepo to v8.2.4 ([#539](https://github.com/neiist-dev/neiist-website/issues/539)) ([5498d0d](https://github.com/neiist-dev/neiist-website/commit/5498d0d83eff2c7ae78f1657124c57d1cc55cdc7))
* **deps:** update mantine monorepo to v8.3.1 ([#550](https://github.com/neiist-dev/neiist-website/issues/550)) ([9260b67](https://github.com/neiist-dev/neiist-website/commit/9260b67e0f1c304946bb4d82b05e0b575c0765cf))
* **deps:** update react monorepo to v19 ([#404](https://github.com/neiist-dev/neiist-website/issues/404)) ([d57d5c9](https://github.com/neiist-dev/neiist-website/commit/d57d5c9edfa86f99b5dbbf079b59e96296b6c353))
* **deps:** update react monorepo to v19.1.1 ([#531](https://github.com/neiist-dev/neiist-website/issues/531)) ([97247cf](https://github.com/neiist-dev/neiist-website/commit/97247cf946d854866ce6a036aabb88f3dd72c243))
* **deps:** update security deps ([377a5d3](https://github.com/neiist-dev/neiist-website/commit/377a5d3a9255de16c3ea17f75683146057a615b6))
* **deps:** update test deps ([d2ec546](https://github.com/neiist-dev/neiist-website/commit/d2ec5460cd6edd9a2fbae712426197e61239b836))
* **dev-tools:** add pre-commit hook, fix setup script ([0a58854](https://github.com/neiist-dev/neiist-website/commit/0a588546f74363c06b429a3798e7c3f07f41b034))
* **dev-tools:** SIGINT on yarn dev stops docker container ([0a68173](https://github.com/neiist-dev/neiist-website/commit/0a68173f9f0626ccffd3228c3c9aec9059375e89))
* **dev-tools:** updated eslint config for new format used & pre-commit script ([a40d587](https://github.com/neiist-dev/neiist-website/commit/a40d587a34d0575474f19ba08268ffcbfe89e3d0))
* **dinner-shop:** orderKind derivation form cart items category ([5f2b47a](https://github.com/neiist-dev/neiist-website/commit/5f2b47a6de07b1e1ca3a6412aa642f2ad2620061))
* **dinner:** remove fullscreen from waiting page (only be used to ([de3b5b8](https://github.com/neiist-dev/neiist-website/commit/de3b5b819293130a75879fecfda606c1388df766))
* **docker:** fix naming in docker-compose ([427a370](https://github.com/neiist-dev/neiist-website/commit/427a370cb2b512956d995e9274933032b1a69784))
* docs for installation and setup of dev env ([2428b23](https://github.com/neiist-dev/neiist-website/commit/2428b23f1eb593435b2cf5bd1cca4cb64105c2b4))
* email now says location to pickup ([d3be9a8](https://github.com/neiist-dev/neiist-website/commit/d3be9a86f6595e85a86b495832614972e2bac5bb))
* **email:** use gmail app password ([37d22cb](https://github.com/neiist-dev/neiist-website/commit/37d22cb0a7294446f3aff49b1a209c75855d97a4))
* errors arising from previous merge commit ([35be157](https://github.com/neiist-dev/neiist-website/commit/35be157daf2abf3159f045875f75c33510c9c7e2))
* fix Hero and Activities css module issues ([a3b0669](https://github.com/neiist-dev/neiist-website/commit/a3b0669e51dc91b1b08dbf3f41f299c2d464f24e))
* **footer-link:** changed page link to reflect correct page ([775bf80](https://github.com/neiist-dev/neiist-website/commit/775bf8025ebf26824fc3605844b386bb4726f615))
* **fullscreen:** full screen wrapper ([2dd5e4c](https://github.com/neiist-dev/neiist-website/commit/2dd5e4c9401c9b604d20b96d61d55ec984e78efd))
* function order to allow creation of db tables ([b275a36](https://github.com/neiist-dev/neiist-website/commit/b275a3624ed749b378f52913b7bfcf6a906b9fb7))
* gitignore ([7fb1b5a](https://github.com/neiist-dev/neiist-website/commit/7fb1b5ae0ad508d63a2b98c38b3551e64a282449))
* Highlight coordinators styling and cleared code. ([7da84b5](https://github.com/neiist-dev/neiist-website/commit/7da84b5548d1f6c6de068144143e9a1998703658))
* hydration flash on userdata on website reload after login ([e6a8999](https://github.com/neiist-dev/neiist-website/commit/e6a89997ba17effdfe19111a678b87bb56b61ec5))
* ignoring python venv and ensuring init script is run with bash ([28a8b87](https://github.com/neiist-dev/neiist-website/commit/28a8b87636f9620f937260b96f13abc04210bb42))
* image imports homepage ([8e807f8](https://github.com/neiist-dev/neiist-website/commit/8e807f8288ea34c48973f9cb505764fb3180cc27))
* improve color selection by showing variant colors as colored circles ([962f28a](https://github.com/neiist-dev/neiist-website/commit/962f28a080712e5d908f5601582bb0ee6b5e39b4))
* improve viewport settings and enhance footer styling for better layout ([55eab40](https://github.com/neiist-dev/neiist-website/commit/55eab402a7be14871d14a18126e1e90357137b7c))
* increase payload limit for URL-encoded data in storeRoute ([1f53aff](https://github.com/neiist-dev/neiist-website/commit/1f53aff2f64d67d59f9de1f7f841f9af9f7b802f))
* inline editing on safari and webkit browsers ([848d851](https://github.com/neiist-dev/neiist-website/commit/848d85156ead2e5f710a21ef0e823a409650f78e))
* location tag on events sync ([45dffa2](https://github.com/neiist-dev/neiist-website/commit/45dffa24425e0c77ac8257c328fce50fdf8df119))
* logout redurect use next base url ([b18ee94](https://github.com/neiist-dev/neiist-website/commit/b18ee94a3c35d534d61a635914d9dbbcec4b3984))
* **memberCard:** show linkedin username ([e2283f9](https://github.com/neiist-dev/neiist-website/commit/e2283f944a9e36148b569d537b9d5ec6c1472051))
* memberships api permissions fixed, better variables names and error ([b19b828](https://github.com/neiist-dev/neiist-website/commit/b19b8284dbed2658a4ea10652b1176ede285b0be))
* middleware allow images from public folder ([84cfc02](https://github.com/neiist-dev/neiist-website/commit/84cfc026faaed1bc334caa885d80383547eeb681))
* middleware serve images from public (png, svg) ([8fe9449](https://github.com/neiist-dev/neiist-website/commit/8fe9449903f04f3aae137469189146c0461cc175))
* mobile scalling for activities slider and about-us team grid ([6672721](https://github.com/neiist-dev/neiist-website/commit/6672721fa1d02448c1db6f99cf22332a5371f69f))
* mobile scalling on the shop and product details page ([05d65c0](https://github.com/neiist-dev/neiist-website/commit/05d65c0161f555fc3b234492e252fe4955de6f28))
* name of hero assets ([1deadc4](https://github.com/neiist-dev/neiist-website/commit/1deadc4c5a3a03c754902b64e00a0a6578f2efb7))
* navbar closing animation on mobile ([e2b9b7e](https://github.com/neiist-dev/neiist-website/commit/e2b9b7e1e5d01568bf145b5816f65c4cb8ff70ea))
* new fuzzy search params for User search on NewOrderModal ([a740f1e](https://github.com/neiist-dev/neiist-website/commit/a740f1e4c1717a06ceedb090eeb296213d886955))
* new membership data type + code refactor ([bed3dce](https://github.com/neiist-dev/neiist-website/commit/bed3dceebc0d2bc320b8adb50df4f334442a7332))
* new orders stock override dialog formating ([df55824](https://github.com/neiist-dev/neiist-website/commit/df55824bab164b0196c4ab738088f65103324f15))
* notion api auth headers for google calendar integration ([3a333f1](https://github.com/neiist-dev/neiist-website/commit/3a333f1963e83b4b5ee6c263d68ee9cce41f5443))
* notion api database query method ([f79655d](https://github.com/neiist-dev/neiist-website/commit/f79655dc6117a20de6db775c28dad51ab335bd97))
* notion api webhook with validation using @notionhq/client ([82c7f51](https://github.com/neiist-dev/neiist-website/commit/82c7f514faa09f9eb2c6f808493bf6b8e3bf60b7))
* notion calemndar api using webhook and cache ([9a7aed5](https://github.com/neiist-dev/neiist-website/commit/9a7aed5c065977e166accda4fe464db9eed06622))
* orderKind payment methods for Jantar de Curso ([2545e9f](https://github.com/neiist-dev/neiist-website/commit/2545e9fc8486c44e024c0564f05b7ec941f53dfa))
* password mismatch example env and setup.sh with schema ([05cbb8d](https://github.com/neiist-dev/neiist-website/commit/05cbb8dc548bc8d39b531112f69d6eab5cdf81d3))
* paths to .md files ([4aa43ae](https://github.com/neiist-dev/neiist-website/commit/4aa43ae2108549f62410d7d4b1bd73a02316bce0))
* **payment:** correct enum for POS payment methods for normal categories ([f1054df](https://github.com/neiist-dev/neiist-website/commit/f1054dfc80fdacf112e89e1c2a3c31742db1a3bc))
* phone number saving on new order creation and user order canceling ([0abda28](https://github.com/neiist-dev/neiist-website/commit/0abda28b41eedb551a2524b884d5ac8c226592c2))
* photo management card ([a53cf59](https://github.com/neiist-dev/neiist-website/commit/a53cf592891946cd5f1c4a665cfc1138402cd8d8))
* Product Details images. ([6d64956](https://github.com/neiist-dev/neiist-website/commit/6d6495680591bfa5baa3edba05bfe3dcb021b587))
* **products:** image upload format ([4e8b8c0](https://github.com/neiist-dev/neiist-website/commit/4e8b8c089f06ee7a405c8da3ba8b6ca31efde0f6))
* profile page css ([2a8bada](https://github.com/neiist-dev/neiist-website/commit/2a8bada2e69e9a81fb18ce0701e49d1fdb73f1d7))
* **profile:** now able to delete contacts methods and update the data on the locked section can only be changed on fenix ([269c04d](https://github.com/neiist-dev/neiist-website/commit/269c04dbe9301596a92da5c0c6f5df4893dadf5e))
* **redirect:** fix data autofill redirect behavior in OrderDetails [#444](https://github.com/neiist-dev/neiist-website/issues/444) ([a93a1c5](https://github.com/neiist-dev/neiist-website/commit/a93a1c5e89b627fd7d1318dbdf0e7948226c9fee))
* refactor excel orders export ([5177190](https://github.com/neiist-dev/neiist-website/commit/51771909f360fe8c7d3dc7892be421fcac8debfc))
* remove broken dependencies from the shop ([ab35cc6](https://github.com/neiist-dev/neiist-website/commit/ab35cc66cee448948060c8eaca0d6397cc4eb289))
* remove debug console.log from DivPersonCard component ([1cd4837](https://github.com/neiist-dev/neiist-website/commit/1cd483739db9184fce729fa8960aad55da97b24f))
* remove redundant express.json() ([5c806d5](https://github.com/neiist-dev/neiist-website/commit/5c806d5d02c0de3bb3beb128861475ded92f669e))
* remove unused fenix (tecnico api v2) scopes ([713253f](https://github.com/neiist-dev/neiist-website/commit/713253f90b47ca2f93dd220dcb0024105edb5d47))
* route url redirect to confirmation page ([0cae6c0](https://github.com/neiist-dev/neiist-website/commit/0cae6c0cac8ae85a467fcd1d40730bd975b9ced2))
* **scripts:** input validation in setup.sh and remove deprecated version in docker-compose.yml. ([e963034](https://github.com/neiist-dev/neiist-website/commit/e963034f36c03f2295783019cde024b5ad30bb99))
* search users on NewOrderModal ([238cfd1](https://github.com/neiist-dev/neiist-website/commit/238cfd160411012eff4b1a5e12abcff256371b64))
* **setup:** Script was referencing old location of script. ([77368e8](https://github.com/neiist-dev/neiist-website/commit/77368e840fef2f66b79838b562e3ef68bb739d43))
* shop schema name for payment_checked_by ([3f530f1](https://github.com/neiist-dev/neiist-website/commit/3f530f1beb92f4c292d429e121834531fcb241b6))
* **shop:** allow add-to-cart for products without variants ([75811d3](https://github.com/neiist-dev/neiist-website/commit/75811d305528ba98574b44e2ba3042b0b2beeb67))
* **shop:** change max upload size of files for images ([1fd57bc](https://github.com/neiist-dev/neiist-website/commit/1fd57bc699e7ee8f06cc2d861b819cdfa86522f3))
* **shop:** correctly identify OrderKind on CheckoutForm and ProductDetails ([4f970fb](https://github.com/neiist-dev/neiist-website/commit/4f970fbc3ebdcba1dfa9ee9d199de4c18ad671ad))
* **shop:** css changes ([5af7d4c](https://github.com/neiist-dev/neiist-website/commit/5af7d4cbada744ac328111a8776c45aec5caf2ec))
* **shop:** new messages for payment order overlay confirmation ([9987bfe](https://github.com/neiist-dev/neiist-website/commit/9987bfe273ed36fd1f5e9ed4f81dd97949791fc4))
* **shop:** show apple pay option correct ([fc9a688](https://github.com/neiist-dev/neiist-website/commit/fc9a688e8666f9f7e1ad753bf1e83e12efa41cd3))
* **shop:** variant order and block cart updates for special categories ([967ec51](https://github.com/neiist-dev/neiist-website/commit/967ec51d908f5b82c3509b06d37e58f245c6514a))
* show all academic years on the about us page ([01ed4c7](https://github.com/neiist-dev/neiist-website/commit/01ed4c7986d83d2e5b88ea8c1675c59bcf8944eb))
* show first name, last name and position on the user menu ([d7617d5](https://github.com/neiist-dev/neiist-website/commit/d7617d5d214de8d917abca62431e49f2a4e29f24))
* small scalling issues on mobile and larger screens ([c664894](https://github.com/neiist-dev/neiist-website/commit/c664894748cf73927c3cd77a0c1aa410662f87bb))
* sql getter functions ([60e1fa4](https://github.com/neiist-dev/neiist-website/commit/60e1fa444b20615cbf585a35ae716c7ca05bd829))
* style of descprition on the activity card ([1d66e5d](https://github.com/neiist-dev/neiist-website/commit/1d66e5d1e770b12c94db3582090f4b0157066ce3))
* **style:** about us description font size and scalling. Home page activities scalling on mobile ([4fb25ea](https://github.com/neiist-dev/neiist-website/commit/4fb25ea5add94907316966c42a7254940475d467))
* **styles:** mobile scalling fixed for some components. ([b445e3b](https://github.com/neiist-dev/neiist-website/commit/b445e3bb10109bbc223b5d608b419a644d49f7e0))
* sumup use amount information from db not client ([4e5304a](https://github.com/neiist-dev/neiist-website/commit/4e5304a911fe2608e63e5291b276eea998c70970))
* **sumup:** better product descprition ([e9adf9b](https://github.com/neiist-dev/neiist-website/commit/e9adf9b1e6713659a6ccc0da54d7fc21c3cb1323))
* **sumup:** send complete descprition with list of products in order, ([86178f4](https://github.com/neiist-dev/neiist-website/commit/86178f40a9d6a7893dd808ec4667f636fd117d0a))
* typo on campus settings on email template ([e246431](https://github.com/neiist-dev/neiist-website/commit/e246431bf68cd694a817387b029ad7f92c24fcaa))
* typo on deploy actions ([660d965](https://github.com/neiist-dev/neiist-website/commit/660d965c79c38079b70516f94ec716c78af66667))
* **UnauthorizedPage:** fixed size it is now centenred and shows footer and navbar. ([9433131](https://github.com/neiist-dev/neiist-website/commit/9433131662c4e5e857ebfecaa0a67926b7cce63a))
* update NavBar and ShopPage content; correct order deadline in products ([3065c45](https://github.com/neiist-dev/neiist-website/commit/3065c459f1883b61814224121acb4dde07292aca))
* update Node.js version to 24.11.1 in .nvmrc and installation guide ([2747fd2](https://github.com/neiist-dev/neiist-website/commit/2747fd2b2c64685862ad616e64ddf2dab11b619d))
* Updated url of links in the user menu. ([27f5cc0](https://github.com/neiist-dev/neiist-website/commit/27f5cc041908287f77990f63dee44b684a1154a5))
* use webcal for google calendar subscripition ([5b277c7](https://github.com/neiist-dev/neiist-website/commit/5b277c71a28f729060cff1561fb0fbbf44f56bec))
* **userContext:** user context now auto reload on sucessful login ([ca7059d](https://github.com/neiist-dev/neiist-website/commit/ca7059d5c286dfae20cd6fc9e14426cf6cb1d476))
* when adding a new department it ask/reminds the user to add the new roles for that department. ([8ea7c9d](https://github.com/neiist-dev/neiist-website/commit/8ea7c9dff7fb456cb911a2e2d55a3ee2d06ba644))

## 1.10.1

### Patch Changes

- Added MBWay as a payment method in checkout flows where it is allowed by order-kind rules.
- Updated the Jantar de Curso pending email to include MBWay payment instructions and the assigned number.
- Added deterministic MBWay number allocation from a configured pool, with each configured number weighted for up to 30 allocations.

## 1.10.0

### Minor Changes

- Added support for Special Categories to the shop.
- Implemented category-driven overrides for some flows on the shop experience:
  - POS-style checkout with no user/email requirements (To be used in Churrascos via the future mobile app)
  - Activity auto-registration on successful purchase
  - Select custom email dispatching
  - Different order status for special categories
- Special categories are excluded from default storefront queries but remain accessible in management interfaces.

## 1.9.1

### Patch Changes

- Display sumup transaction id on the orders table and enable search for it.
- On bulk email send it now asks for the correct google account to use.

## 1.9.0

### Minor Changes

- Shop and product management overhaul:
  - Reworked product create/edit into dedicated flows/pages with reusable management cards
  - Added dynamic variant definitions with automatic Cartesian-product variant matrix generation
  - Introduced TagInput + ColourPicker integration with named color variants support
  - Improved ProductForm structure/styling and responsive behavior
  - Added product archiving/deletion flow and improved shop management empty states

## 1.8.2

### Patch Changes

- Replaced ProductForm validation error state with toast notifications
- Enhanced dbUtils delete functions with improved error handling and mapping
- Added toast notifications for ShopManagement action errors

## 1.8.1

### Patch Changes

- Improved ProductDetail variant selection logic and stock handling
- Added no-image placeholder support for ProductCard and ProductDetail image sections
- Improved ProductForm calculations and variant definitions UX limits

## 1.8.0

### Minor Changes

- Added SumUp readers management and POS payment flow (send payment to physical TPA)
- Added Apple Pay integration with SumUp

## 1.7.2

### Patch Changes

- Added Next.js cron job to auto-cancel pending orders after 72h and send email notifications
- Added explicit message when event capacity is reached

## 1.7.1

### Patch Changes

- Added pickup_deadline to orders across SQL, dbUtils, and UI/UX
- Admin can override stock or order deadline when adding orders to the database

## 1.7.0

### Minor Changes

- Added SQL trigger to restock limited stock items on order cancellation
- Added created_by property to orders table
- Fixed SumUp UUID and transaction code persistence to the database
- Enforced stock and order deadline rules in SQL with custom exceptions
- Updated API routes and frontend behavior to reflect SQL enforcement changes

## 1.6.5

### Patch Changes

- Admins and coordinators can edit existing orders (campus, items, phone number, and NIF)

## 1.6.4

### Patch Changes

- Added email sending to selected users

## 1.6.3

### Patch Changes

- Added new filters UI/UX with per-column filtering and dedicated mobile filter UI

## 1.6.2

### Patch Changes

- Added flyout dropdown menu for choosing the product variant

## 1.6.1

### Patch Changes

- Implemented a token-based search logic in PhotoTeamMembers

## 1.6.0

### Minor Changes

- Order Management page redesign
- New order creation and user creation for orders
- My Orders page redesign
- Centerlized user roles checking
- Product Page redesign
- Shop page redesign

## 1.5.1

### Patch Changes

- Persist return URL across the Fenix OAuth flow so users are returned to the page they started on

## 1.5.0

### Minor Changes

- Activities Page
- Calendar with all NEIIST events updated from notion
- User sign up to events
- Events management for admin

## 1.4.1

### Patch Changes

- Use both emails to filter meetings
- Use batching and api rate limit to avoid getting denied by google api
- Code clean up

## 1.4.0

### Minor Changes

- Notion and Google Calendar Integration

## 1.3.0

### Minor Changes

- Upgraded to Fenix API v2 for user data retrieval and course information.
- Added OAuth state validation and refresh token support for more secure and persistent sessions.
- Standardized cookie naming and handling across all auth endpoints.

## 1.2.3

### Patch Changes

- Updated installation docs with more details

## 1.2.2

### Minor Changes

- Updated installation and setup docs
- Admin override and permission changes via env file in dev mode

## 1.1.2

### Patch Changes

- Changed interface/type names and reordered imports
- Fixed style of description on the activity card

## 1.1.1

### Minor Changes

- Added new CV-Bank API using Google service account and in-memory cache

## 1.0.1

### Patch Changes

- Fixed navbar closing animation on mobile
- Improved logout redirect and callback handling for Fenix API

## 1.0.0

### Major Changes

- About Us
  - Redesigned About Us page with improved team grid and mobile scaling
  - "JoinUs" component for About Us page
  - Updated About Us description font size and scaling

- Activities Carrousel on Homepaeg
  - Improved activities slider scaling and responsiveness
  - Improved activities and hero responsiveness on homepage

- Homepage
  - New hero styling and improved responsiveness
  - Student on hero campus image now loops around and supports arrow keybinds for movement

- CV-Bank & Profile
  - New Profile Page design and CV-Bank integration
  - Added new fields to user database: GitHub and LinkedIn usernames

- Deployment & Scripts
  - Added deploy actions and scripts
  - Fixed deploy action typos and nvm path
  - Improved gdrive auth and setup scripts
  - Disabled features for first deploy

## 0.9.0

### Minor Changes

- Fixed name of hero assets
- Fixed PDF CV download formatting
- Fixed style of description on the activity card

## 0.8.1

### Patch Changes

- Moved setup script into scripts folder
- Repo cleanup and removed old assets

## 0.8.0

### Minor Changes

- Shop & Product Management
  - Improved image imports and product details image handling
  - Improved product details: all images shown, variant selection resets image
  - Added product image routes to local patterns
  - Simplified middleware/proxy logic
  - Fixed categories editing and creation on product form
  - Improved photo management card

## 0.7.0

### Minor Changes

- Notion Calendar provider:
  - Add support for Notion API v2022-06-28
  - New route to serve a calendar feed in ICAL format
  - For Meetings only displays the one where the user is an attendee
  - Add a link on the Profile page to access the feed and directly Add to Google Calendar

## 0.6.0

### Minor Changes

- Shop and Product Management
  - Added shop categories for better product organization
  - Introduced product variants (color, size) with support for images
  - Enabled creating, editing, and removing product variants and stock
  - Updated product cards to show thumbnails for all available variants
  - Improved product management with support for multiple colors and sizes per product

  Orders
  - Added "My Orders" page with filters
  - Added "Orders Management" page with status and search filters

  Cart
  - Fixed cart item counter to correctly reflect items in the cart

  Database
  - Updated Postgres init.sql to support new features

## 0.5.0

### Minor Changes

- Use FuzyFind search (fuse.js) for all the search functionality on the page.

## 0.4.0

### Minor Changes

- Shop database tables and sql functions:
  - Create a new product and its varients
  - Add a new varient to an existing product
  - Get all available products with their varients
  - Get a specific product with its varients via product id
  - Update a product and its varients
  - Create a new Order
  - Get all orders with their order items
  - Update order details and status
    Shop main page:
  - List all products with their varients
  - View a specific product with its varients and add to cart option
    Shop management page:
  - Add a new product and its varients
  - Edit an existing product and its varients
  - Update and view the stock of each product

## 0.3.0

### Minor Changes

- Store the events/activities data on db. New page for managing the events/activities.

## 0.2.1

### Patch Changes

- Fix Hero and Activities css module issues

## 0.2.0

### Minor Changes

- Add and configurate the `changeset` package to automate changelog and version management.
