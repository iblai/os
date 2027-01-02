# Changelog

## [1.17.0](https://github.com/iblai/os/compare/v1.16.2...v1.17.0) (2027-01-02)

### Features

* **chat:** keep Log Out in the agent menu inside the Chrome extension ([bc33cce](https://github.com/iblai/os/commit/bc33cce493b4ff13a086aa51cc6dfa81f89a254d))
* **chat:** tell the extension panel its menu can sign out ([7989f07](https://github.com/iblai/os/commit/7989f075322170bd548f3edc3416db2e5d302b80))

### Bug Fixes

* **dev:** address the pre-push review on the bundler switch ([32a0d34](https://github.com/iblai/os/commit/32a0d348c1fd5c43a50491d9301e5668aaa83541))
* **dev:** make the webpack switch work on a copied .env, and keep Sentry for e2e ([a96faba](https://github.com/iblai/os/commit/a96faba34415869d5dfd949970707e64e8d30a47))

### Performance

* **dev:** cut dev compile time with Turbopack and SDK barrel optimization ([432e2fb](https://github.com/iblai/os/commit/432e2fb057833f08ddaf39300cbbd01f8d80eed5))

### Chores

* **tauri:** record app-v0.95.38 downloads ([54056e8](https://github.com/iblai/os/commit/54056e8ec940455fd098ec88556cd4df2bb1e028))
* **tauri:** record app-v0.95.38 downloads ([aab9047](https://github.com/iblai/os/commit/aab9047779e46ce1af24faf6ff19518f4dc15a08))

## [1.16.2](https://github.com/iblai/os/compare/v1.16.1...v1.16.2) (2026-12-27)

### Chores

* **deps:** clear the four high advisories the audit gate reports ([ee7b534](https://github.com/iblai/os/commit/ee7b5347f3b65e45b955130fa15cb0a93f957cee))
* **deps:** patch the open security advisories ([18b2fb2](https://github.com/iblai/os/commit/18b2fb24eba60855c3f4831de0b749da5e94b9a5))
* **deps:** say where the two lifted packages actually reach ([4d354a7](https://github.com/iblai/os/commit/4d354a727e1c6955c35d68af272736cdf83adefa))
* **tauri:** release app-v0.95.38 ([5a4e0f0](https://github.com/iblai/os/commit/5a4e0f09df8a6a5c315dbb8cd7dba6e4f35575bb))

## [1.16.1](https://github.com/iblai/os/compare/v1.16.0...v1.16.1) (2026-12-26)

### Bug Fixes

* **chat:** carry the panel marker in the frame, not the tab ([ff2044d](https://github.com/iblai/os/commit/ff2044d832aa4e2e858132c8883285283d421de3))
* **chat:** carry the panel marker through the sign-in round trip ([1eadf83](https://github.com/iblai/os/commit/1eadf83d5b1bb15d75376c6878e7f5e5fba95ebd))
* **chat:** give the panel marker a second carrier for the sign-in round trip ([6842cb4](https://github.com/iblai/os/commit/6842cb4404a7b07fc95f2d081edce936238c77fc))
* **chat:** let pn-10 tell an absent agent from a slow one ([ccfb239](https://github.com/iblai/os/commit/ccfb239650e6ccc3e75acc155d7f39d0ac45ae74))
* **chat:** restore an agent without reloading the ones beside it ([9dae232](https://github.com/iblai/os/commit/9dae2322ef026c60e840f9a4c54fa3107c15cee3))
* **chat:** seat a maximized agent's predecessor where it sat ([fdd46e8](https://github.com/iblai/os/commit/fdd46e89a25eafe8d2239e7b2ed0fdd8555e5710))
* **chat:** size the panel tests by the row, not the window ([79e8d29](https://github.com/iblai/os/commit/79e8d296cceebc5586320b58ddec0e61a5285f3c))
* **chat:** stop a restore from parking a panel for good ([ace300a](https://github.com/iblai/os/commit/ace300ab7fa81655a903ab9f361a8e63d9692200))
* **chat:** tell a list that failed from one with nothing in it ([1aaa5c5](https://github.com/iblai/os/commit/1aaa5c5300c5129e5b5521e9ea4e63bba8e0e2b9))

### Documentation

* **chat:** drop comments left behind by the restore rewrite ([4883265](https://github.com/iblai/os/commit/48832651f6e0e261adfc85a7c949b23622ed84b0))

### Tests

* **agent panels:** give pn-12 the retry budget a 500 actually costs ([676125f](https://github.com/iblai/os/commit/676125f78271b39458584af52803e0d6c0cfca47))
* **e2e:** count the picker's choices once the list is on screen ([1fea828](https://github.com/iblai/os/commit/1fea8283da32c9252d77337145537ea015e91f8c))
* **e2e:** pn-08 describes the slot rule it actually checks ([705e7e1](https://github.com/iblai/os/commit/705e7e1da72826c049426c66f013b2cfafb3f52d))

## [1.16.0](https://github.com/iblai/os/compare/v1.15.0...v1.16.0) (2026-12-22)

### Features

* **channels:** let users chat with agents from Teams, Telegram, WhatsApp, Slack and SMS ([eab015b](https://github.com/iblai/os/commit/eab015be437f1bbfb5c03ccba6721f0032c6ada9))

### Bug Fixes

* **deps:** lift parse5 to 8.1.1 for GHSA-wp8c-jm64-5g84 ([619332f](https://github.com/iblai/os/commit/619332fe59039e18f51deef3039e12126861a06c))
* **deps:** move the markdown renderers to the parse5 8 releases ([71e241b](https://github.com/iblai/os/commit/71e241b6c70cd8c1c93428b7017aa63039eb05fb))

### Chores

* **deps:** bump iblai-js to 4.11.0 ([a21ed5d](https://github.com/iblai/os/commit/a21ed5de22fcca2b1cfa7f54b249e70c1d191302))

### Tests

* **e2e:** cover agent channels in journeys 114, 116, 125 and 126 ([a7d05c9](https://github.com/iblai/os/commit/a7d05c91e66e9cc0366b7c5a1364d50f98d8c8f1))
* **e2e:** match the channels journeys to the link check and the flag ([062d1f6](https://github.com/iblai/os/commit/062d1f6a5211c15ab324b3ab848ba83f8e1a8755))
* **e2e:** point journey 79 at the renumbered channels journey ([4d65599](https://github.com/iblai/os/commit/4d655998bf38efe110e379750f5a469794893f89))

## [1.15.0](https://github.com/iblai/os/compare/v1.14.0...v1.15.0) (2026-12-21)

### Features

* **explore:** let a user pick the agent they land on ([8b37558](https://github.com/iblai/os/commit/8b375585949b68532a47e0eca2c036640d9a5d3f))

### Bug Fixes

* **explore:** follow the last pin clicked, not the slowest request ([517d591](https://github.com/iblai/os/commit/517d5915593837db65b289b7750b17b79bc71730))
* **explore:** identify a pinned agent by id, and give each pin its own spinner ([23919e6](https://github.com/iblai/os/commit/23919e634a8353251a6c5e81340931850c8d935c))
* **explore:** judge a response by when it was asked for, and stop skipping real failures ([0bf8a18](https://github.com/iblai/os/commit/0bf8a18e438d9a7cf2013ed78692f7a4039d37c5))
* **explore:** make the default-agent checkpoints assert, and the pin honest ([c8f1002](https://github.com/iblai/os/commit/c8f100231b3fa837f2a867132f415a80c6023609))
* **explore:** measure the guard from when the change was sent, and test it ([062453a](https://github.com/iblai/os/commit/062453a053845170007b5f3fb83896f851b36d40))
* **explore:** require the re-read to have succeeded before trusting it ([09b44c6](https://github.com/iblai/os/commit/09b44c610062b4aa59fe09f1ca9c9a96229a6958))
* **explore:** trust a re-read only once the change was accepted ([be8aec5](https://github.com/iblai/os/commit/be8aec5166211d051c844aebf5184dda5eb4d080))

### Chores

* **deps:** take the SDK release carrying the default-agent endpoints ([74ec3b8](https://github.com/iblai/os/commit/74ec3b899579c0f43c019ce351611e3adca36eba))

## [1.14.0](https://github.com/iblai/os/compare/v1.13.0...v1.14.0) (2026-12-18)

### Features

* **rbac:** load platform permissions on demand ([a5e8cce](https://github.com/iblai/os/commit/a5e8ccec2aec997e04a75b8d4502c0a5a338dcd6))
* **rbac:** record when platform permissions have loaded ([d76623a](https://github.com/iblai/os/commit/d76623ab1d9981bdabe7d268768806c611278eb7))

### Bug Fixes

* **modal-links:** ask for platform permissions when an Invites link waits ([9a286ae](https://github.com/iblai/os/commit/9a286ae6338db51b73aab3c321fa28b20efbe5ae))
* **modal-links:** check the tab the window shows and Add Prompt's write access ([66a113d](https://github.com/iblai/os/commit/66a113d5252de35be6933a1631a36d882444b51c))
* **modal-links:** need the linked tab, and stop waiting on lost permissions ([33dae95](https://github.com/iblai/os/commit/33dae951ed4bb2f014798e4f3f9b9139221be9ee))
* **modal-links:** refuse Invites where permissions never load; hold waiting links ([d02e922](https://github.com/iblai/os/commit/d02e922c3ea0213de1a6e66fbd64ac6bdc79751a))
* **navigate:** forget app-opened windows when the User/Admin view flips ([6363b07](https://github.com/iblai/os/commit/6363b07847a4b5eef81f1d90b38789726e83c2ba))
* **navigate:** gate ?modal= links by the entry point's own check ([6f89fb8](https://github.com/iblai/os/commit/6f89fb86b35c02e5ceb06b4495e647b3c992cb1e))
* **navigate:** key app-opened windows by view; let allowed ones open first ([8280070](https://github.com/iblai/os/commit/828007010a3a5904fe4515177c78a87846966baa))

### Refactors

* **mentor-segments:** export mentorSegmentConfigFlags ([152f986](https://github.com/iblai/os/commit/152f9869a5142561c85d68d0c7a32a7b7dda309e))
* **mentor-segments:** move the segment list into a module with no hooks ([3332382](https://github.com/iblai/os/commit/333238241a0e6cade6953c6516a95a2108c89824))
* **sidebar:** move entry checks into useAdminEntryAccess ([ce5ea4b](https://github.com/iblai/os/commit/ce5ea4b11278c54019f09aa78fab17e371bba25d))

### Documentation

* **e2e:** add journey 123 modal-link-access to the coverage docs ([2a90161](https://github.com/iblai/os/commit/2a901615f9351555025b6cdd61f8f4d7308c2760))
* **e2e:** add mla-11 to mla-17 to the coverage docs ([c10a126](https://github.com/iblai/os/commit/c10a126d8c89c27c7b750db47a4a4e9d08e97cc3))
* **e2e:** add mla-18 and mla-19, reword mla-11 in the coverage docs ([f9e27cf](https://github.com/iblai/os/commit/f9e27cfb18fc7f9db8115606cb503d656c4b0c73))
* **e2e:** describe the new mla-11 in the coverage docs ([5c65313](https://github.com/iblai/os/commit/5c65313acf1f08202956c2a6cf5043c9d610f48a))
* **e2e:** describe the on-demand mla-11 in the coverage docs ([27e00cd](https://github.com/iblai/os/commit/27e00cdaa06c50125d043dae61ae4fa2509409ca))

### Tests

* **e2e:** journey 123 checks who a ?modal= link opens a window for ([69ccd4e](https://github.com/iblai/os/commit/69ccd4eac7a9033112786de06dd18bb24995a765))
* **e2e:** journey 123 covers waiting windows, Add Prompt access, old tabs ([5bcb417](https://github.com/iblai/os/commit/5bcb4174b731875f92ed855b47268df3c369b7a2))
* **e2e:** mla-11 holds a waiting link, refuses Invites on mentor domains ([3e1f8e8](https://github.com/iblai/os/commit/3e1f8e8585b0717705823e3fa3e7ab67ad1892ee))
* **e2e:** mla-11 Invites link asks for permissions itself ([807f0a0](https://github.com/iblai/os/commit/807f0a0f6e7bb0fa22442015fce901bc5accde04))
* **e2e:** pin the review fixes in journey 123 (mla-11 to mla-17) ([ac38b59](https://github.com/iblai/os/commit/ac38b59f1387b6b8bf18ac4e5118cb698dad619b))
* **modals:** stub the ?modal= link gate in modal render tests ([c42e054](https://github.com/iblai/os/commit/c42e05481cadf6756bcc4d0fc01fc78825877ff1))

## [1.13.0](https://github.com/iblai/os/compare/v1.12.1...v1.13.0) (2026-12-18)

### Features

* authenticate Data Manager calls with the DM token ([a508cfe](https://github.com/iblai/os/commit/a508cfe49f57bb16358112d6c0602f59b0e33e15)), closes [iblai-platform#3086](https://github.com/iblai/iblai-platform/issues/3086)

### Bug Fixes

* read the session token in isLoggedIn, and compare chat frames to it ([2fa5623](https://github.com/iblai/os/commit/2fa56237015d2149ac1ce898786f796b92e29a4f)), closes [#761](https://github.com/iblai/os/issues/761)

## [1.12.1](https://github.com/iblai/os/compare/v1.12.0...v1.12.1) (2026-12-17)

### Bug Fixes

* **chat:** render $$ formulas written over several lines ([9aa9804](https://github.com/iblai/os/commit/9aa98041a14fd278862fe8e60f62d5e0274f6dd2))
* **deps:** vite 8.1.7 for GHSA-p4f5-76q4-ffq7 ([1ec2cb8](https://github.com/iblai/os/commit/1ec2cb89a8b3af8231ec1edb927b11dffee84fb5))

### Chores

* **deps:** bump iblai-js to 4.8.2 ([d728b4b](https://github.com/iblai/os/commit/d728b4ba0c1df321d18627a734d803ba50426b39)), closes [iblai-web-frontend#2348](https://github.com/iblai/iblai-web-frontend/issues/2348) [iblai-web-frontend#2347](https://github.com/iblai/iblai-web-frontend/issues/2347)

### Tests

* **e2e:** cover chat maths without markers and offline time tracking ([f433da1](https://github.com/iblai/os/commit/f433da153db6406df42287e951ee119e419e2833)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* **e2e:** renumber time-tracking journey to 123 ([da5804b](https://github.com/iblai/os/commit/da5804b33c5c3cd70099ff1be8aacb0d546ffdec))
* **e2e:** spend-cap status is not read while offline after a tab return ([278c4b6](https://github.com/iblai/os/commit/278c4b641ad3cb3a6e815cd7be82562d15d41076)), closes [iblai-platform#3147](https://github.com/iblai/iblai-platform/issues/3147)
* pin the new $$ line-ending rule in the remark-math patch check ([edd46e5](https://github.com/iblai/os/commit/edd46e5a46e50a331765201f1baca6dc99ca3844)), closes [iblai-web-frontend#2347](https://github.com/iblai/iblai-web-frontend/issues/2347)

## [1.12.0](https://github.com/iblai/os/compare/v1.11.0...v1.12.0) (2026-12-16)

### Features

* **agent-settings:** show whether a website is approved, on iblai-js 4.8.0 ([f2d594c](https://github.com/iblai/os/commit/f2d594c5ac3395bd6ab17dcf4b03a76f0670207f)), closes [iblai/iblai-platform#2949](https://github.com/iblai/iblai-platform/issues/2949)

## [1.11.0](https://github.com/iblai/os/compare/v1.10.1...v1.11.0) (2026-12-16)

### Features

* **chat:** add an agent to the panels from the dock ([7588b4a](https://github.com/iblai/os/commit/7588b4ae111217b2f9fb87c118669e10fe7e6700))
* **chat:** open other agents beside the one in the URL ([b329c55](https://github.com/iblai/os/commit/b329c55b4f6ec02bb71038a10c3f8f51f9aadf87))
* **chat:** show the agent's own picture on its panel ([b44b650](https://github.com/iblai/os/commit/b44b650517f4c9e95db5b976220334a6aa9f98a9))

### Bug Fixes

* **chat:** a free slot decides whether a parked agent returns or takes over ([477c916](https://github.com/iblai/os/commit/477c91619d71718b51d5240e5231385350ad670a))
* **chat:** a parked agent is reachable on a phone, and costs nothing there ([b3ca6f1](https://github.com/iblai/os/commit/b3ca6f19d005573d0fc296fa880d4917ba42a58b))
* **chat:** a parked panel keeps its conversation, and stops nesting itself ([f284971](https://github.com/iblai/os/commit/f2849715d68f8813155c58cd32954177b82e0a5e))

### Tests

* **e2e:** cover the agent panels end to end ([d43ff80](https://github.com/iblai/os/commit/d43ff801615110dbca29a6f2fbe42a308fd29b3e))
* give the chat page's mocks what the panels ask for ([1eeff02](https://github.com/iblai/os/commit/1eeff026fda778af120bda4ef7d8ef62eb761931))

## [1.10.1](https://github.com/iblai/os/compare/v1.10.0...v1.10.1) (2026-12-16)

### Tests

* **e2e:** aft-12 checks the "+" menu has no file rows instead of expecting "+" gone ([a7f2217](https://github.com/iblai/os/commit/a7f221727c347d4dd2eb276ce203b31c33b3b33c))

## [1.10.0](https://github.com/iblai/os/compare/v1.9.2...v1.10.0) (2026-12-14)

### Features

* sell agents through the paywall, with Stripe set up in place ([86a2c80](https://github.com/iblai/os/commit/86a2c80b5b5543bddefd8c709755e3091b2a7d77))

### Chores

* drop the dev-test patch suffix from the version ([3433c43](https://github.com/iblai/os/commit/3433c4347de4a06ac72b13e0c786fe4208be5e18))
* package version updated for dev test ([feb0420](https://github.com/iblai/os/commit/feb0420d9d804583b82631bbb91d3e79f670c936))

## [1.9.2](https://github.com/iblai/os/compare/v1.9.1...v1.9.2) (2026-12-14)

### Chores

* **deps:** bump @iblai/iblai-js to 4.6.1 ([b537dc4](https://github.com/iblai/os/commit/b537dc4e981b2d1c3cfbb9bf29245874d01e7305))

### Tests

* **e2e:** journey 96 covers the backend's refusal and signed-out paste and drop ([4bf12c4](https://github.com/iblai/os/commit/4bf12c4fa7444b4cbd3b4303a444c0ecf13a4639))

## [1.9.1](https://github.com/iblai/os/compare/v1.9.0...v1.9.1) (2026-12-14)

### Bug Fixes

* **chat:** save canvas exports from embedded frames on iblai-js 4.4.2 ([0d96ca6](https://github.com/iblai/os/commit/0d96ca6df79ac169a2de223371f18bd2419d3aaf)), closes [iblai/iblai-platform#2680](https://github.com/iblai/iblai-platform/issues/2680) [iblai/iblai-web-frontend#2341](https://github.com/iblai/iblai-web-frontend/issues/2341)

### Chores

* **tauri:** record app-v0.95.37 downloads ([b00474f](https://github.com/iblai/os/commit/b00474fcff0007cf6998348ce53ad1caf2a9c6a3))
* **tauri:** record app-v0.95.37 downloads ([d892440](https://github.com/iblai/os/commit/d892440792930f5d4f1ed57709ff8c027dd31d51))

## [1.9.0](https://github.com/iblai/os/compare/v1.8.2...v1.9.0) (2026-12-14)

### Features

* **desktop:** let a passkey finish a sign-in ([280e08c](https://github.com/iblai/os/commit/280e08ce1ba4868547234057e5169911d43cf446))

### Bug Fixes

* **desktop:** do not lose the sign-in when the system session cannot open ([11a5151](https://github.com/iblai/os/commit/11a5151093e9fabc9deb2c6fd0013a4d7e9e8e6c))
* **desktop:** keep a sign-in in sight when one is already open ([825ecb4](https://github.com/iblai/os/commit/825ecb40b5d0a635e451032d0b1db1b1e71a6379))

### Chores

* **tauri:** release app-v0.95.37 ([5ab9261](https://github.com/iblai/os/commit/5ab9261fb91ed047d049942a468a0033b40a1d20))

## [1.8.2](https://github.com/iblai/os/compare/v1.8.1...v1.8.2) (2026-12-13)

### Chores

* bump iblai-js to 4.6.0 so blocked chat turns show as a notice ([a557407](https://github.com/iblai/os/commit/a55740707eda6cc808e1bb2a7918f67dcb175f6a))

### Documentation

* **e2e:** record journey 104 block-notice checkpoints in coverage ([57b3963](https://github.com/iblai/os/commit/57b3963c19160a1f272c1393e13f12c9ea2a40a9))
* **e2e:** sync the coverage totals and journey 104's source file ([eb43190](https://github.com/iblai/os/commit/eb431903d7a6c46692986ca4d7ae7fe61010a1af))

### Tests

* **e2e:** add block-notice helpers to the chat page object ([cbe6c07](https://github.com/iblai/os/commit/cbe6c070c81e59129a5bd00a669e2b09c2ad4cab))
* **e2e:** cover the block notice for every block type in journey 104 ([19d42a6](https://github.com/iblai/os/commit/19d42a65767eaabd90640f20cfebc1f749558591))
* **e2e:** run the block-notice checks apart from the Safety-tab agent in journey 104 ([43fd409](https://github.com/iblai/os/commit/43fd4095a2fcfe56f8d769934f80fa0c06997e2c))
* **e2e:** wait for the block notice in 103, enable in-chat model change for sfr-06/07 ([52057e5](https://github.com/iblai/os/commit/52057e573386b905bba5b4f687d75c69498764a7))

## [1.8.1](https://github.com/iblai/os/compare/v1.8.0...v1.8.1) (2026-12-12)

### Bug Fixes

* **agent-settings:** pass the Allowed File Types labels iblai-js 4.5.0 added ([6d36e92](https://github.com/iblai/os/commit/6d36e922350a03a8571ee33e02cd2db5a189d6e7))

### Chores

* bump iblai-js to 4.5.0 so chat attaches only types the agent's model can read ([de0f7f6](https://github.com/iblai/os/commit/de0f7f6e05b4f193711f84fa46d3358ab9c8608f))

### Documentation

* **e2e:** journey 96 coverage for model-unsupported file types ([7304300](https://github.com/iblai/os/commit/730430058e342606da1bf6f379477945733a6fdf))

### Tests

* **e2e:** journey 96 attaches only types both allowed and supported by the agent's model ([c6cfa4a](https://github.com/iblai/os/commit/c6cfa4aa8db539c025b7727eb5568f72c4926428))
* **e2e:** seed agent settings by API and read file type locks in the settings page object ([9a22b81](https://github.com/iblai/os/commit/9a22b812608f30a5f2461e86d42883a4ab09962f))

## [1.8.0](https://github.com/iblai/os/compare/v1.7.1...v1.8.0) (2026-12-11)

### Features

* **edit-agent:** give the System Prompt card the full width ([5646f7e](https://github.com/iblai/os/commit/5646f7e4c39b5fe7278a084d12c9b30b6c3778d5))
* **edit-agent:** remove the Study Prompt section from Edit Agent › Prompts ([1c531c2](https://github.com/iblai/os/commit/1c531c2cb51174cb1ec43bfbe608f01485e9d3a5))
* **sentry:** tag console errors with the username ([f9efaf0](https://github.com/iblai/os/commit/f9efaf0bb1ed42725e977a7f81bc94e0f519b554))

### Bug Fixes

* **api:** log a failed request once, with its status ([54df773](https://github.com/iblai/os/commit/54df7738313da9493f370f92f92f245e606d5909))
* **chat:** bump @iblai/iblai-js to 4.2.3 for streaming-safe chat maths ([2300e09](https://github.com/iblai/os/commit/2300e092203a4cc385549cf44f00d27e28ec61d1))
* **sentry:** add a fingerprint for console-captured errors ([b048213](https://github.com/iblai/os/commit/b0482133e1d19046746536a58e410b75ed55590b))
* **sentry:** drop the bare duplicate of a logged request error ([31ef572](https://github.com/iblai/os/commit/31ef57277edab20026b7a25c0c735e3c804db79c))
* **sentry:** group chat errors by failure kind ([745a7f8](https://github.com/iblai/os/commit/745a7f85e86c2fb646576535c376ccc24e0554e0))
* **sentry:** group fn=anonymous API errors by endpoint ([92daee3](https://github.com/iblai/os/commit/92daee3c0769e313a3e9e993fc26476968709dac))
* **sentry:** ignore the web-streams error a cancelled page load logs ([aa8ea5e](https://github.com/iblai/os/commit/aa8ea5e0b7a5fa0fd81094011be3289f45cb758e))
* **sentry:** keep grouping console messages with a synthetic stack ([9df315d](https://github.com/iblai/os/commit/9df315d2a52b5cfd5fed92219ddc04a53e0036fc))
* **sentry:** replace course keys and short path ids with placeholders ([e068060](https://github.com/iblai/os/commit/e068060b695bf003437d7cfef2678b126c4f2e0e))
* **sentry:** set the fingerprint in every Sentry init ([993c4ab](https://github.com/iblai/os/commit/993c4ab2c29b3e244e09a403dfc43bb9cce0e9b3))
* **sw:** log expected service-worker failures as warnings ([1970d64](https://github.com/iblai/os/commit/1970d64af5039624d2f0d707e31c5e9f19fc7006)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* **tauri:** fall back quietly when the desktop build lacks a command ([2812acd](https://github.com/iblai/os/commit/2812acd0c075f5553ee547d24edfc7e9e631edff)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* **tauri:** share an unsupported-command check, use it in save-file ([5f66d3f](https://github.com/iblai/os/commit/5f66d3f0c825784cb7fefa15e065f476c16b0064)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)

### Refactors

* delete unused GlobalFileDrop and FileDropZone ([c78c499](https://github.com/iblai/os/commit/c78c499f4e2b75a1824029f8a6dc9b2f8c4ff363))
* **edit-agent:** drop study_mode_prompt from the edit prompt modal ([d456e61](https://github.com/iblai/os/commit/d456e6142a56d780b9b161cb11c38ca70b98c2a6))
* **icons:** remove unused OpenFolderIcon and test every icon ([b9dfda5](https://github.com/iblai/os/commit/b9dfda58a5b960c3b4e8fd8f1c1c9b26ee336441))

### Chores

* bump iblai-js to 4.3.2 for the chat connection and console-noise fixes ([8cf8bf5](https://github.com/iblai/os/commit/8cf8bf5f5bc2dc28268703b6e432f48e98d37ffd)), closes [iblai/iblai-platform#3106](https://github.com/iblai/iblai-platform/issues/3106) [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* bump iblai-js to 4.4.0 so chat error logs carry no conversation ([#3075](https://github.com/iblai/os/issues/3075)) ([b327a98](https://github.com/iblai/os/commit/b327a98fc389a991ea1958eae3c2ed75d9762f0f))
* bump iblai-js to 4.4.0 to keep chat messages out of error logs ([f1e9e4b](https://github.com/iblai/os/commit/f1e9e4ba02ba1bd4c587863d55ebd3fa7f9c8ff8)), closes [iblai/iblai-platform#3075](https://github.com/iblai/iblai-platform/issues/3075)
* **deps:** bump @iblai/iblai-js to 4.0.0 and drop the Google Drive picker packages ([cc41873](https://github.com/iblai/os/commit/cc4187323ac264a10bc4e4bead4073ff54897200))

### Documentation

* drop stale Drive picker and deleted-hook notes ([30b11c6](https://github.com/iblai/os/commit/30b11c6b55dabea69578748d8c48bd61a013e4c7))
* **e2e:** add journey 118 to the coverage map ([c94b054](https://github.com/iblai/os/commit/c94b054200cecc811b5b966aa7d43e36dfb75109))
* **e2e:** coverage for journey 113 (chat error logs) ([95caea3](https://github.com/iblai/os/commit/95caea32868811a44ec919226936bbfbd3d21a86))
* **e2e:** coverage for the connection drop, LLM usage and service-worker checks ([18ca4df](https://github.com/iblai/os/commit/18ca4df99f26976cc75e75a912e907e4af982dfd)), closes [iblai/iblai-platform#3106](https://github.com/iblai/iblai-platform/issues/3106) [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)

### Tests

* **api:** pin one log with status per failed request ([8c6758e](https://github.com/iblai/os/commit/8c6758e5ab2c96ef342eebbb1e3c83abe6cf141e))
* **e2e:** a blocked service worker only warns ([28eaa24](https://github.com/iblai/os/commit/28eaa2411044f404ea9637b892a46d8e98b37f5d)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* **e2e:** a failed chat message never reaches the console log ([e86c61d](https://github.com/iblai/os/commit/e86c61deb815a758f598419ca16bfee6d5afaa8f)), closes [iblai/iblai-platform#3075](https://github.com/iblai/iblai-platform/issues/3075)
* **e2e:** close the Connection lost toast before journey 77 sends again ([ba048a6](https://github.com/iblai/os/commit/ba048a691a7de517c659228c7d82754c5de18e6d))
* **e2e:** create journey 106's agent from Projects, not an agent page ([5193885](https://github.com/iblai/os/commit/5193885b89576c7988517974ccd24680ff8a686d))
* **e2e:** fix the Prompts tab Edit index and two timing flakes ([71a1485](https://github.com/iblai/os/commit/71a148517ec0628f9d1680a8b15166a33f2b6955))
* **e2e:** journey 113 reads every console argument before scanning it ([b3e94a7](https://github.com/iblai/os/commit/b3e94a7332d15ca448366b4fbdb9d9c96ba0c06f))
* **e2e:** journey 113 scans console arguments only once the console is quiet ([141ff28](https://github.com/iblai/os/commit/141ff2870ed8cf9f2e391199b389890d3bff1763))
* **e2e:** journey 113, chat error logs never carry the user's message, reply or page ([8b9e848](https://github.com/iblai/os/commit/8b9e8481820342f44b2df3ced24ed256681d776d))
* **e2e:** journey 118, chat maths reports nothing to Sentry while a reply streams ([8ae64c2](https://github.com/iblai/os/commit/8ae64c294007a442f152b626f3a5f736dd588e79))
* **e2e:** journey 119, a dropped chat connection keeps the answer and recovers ([8c1375e](https://github.com/iblai/os/commit/8c1375ed07abffba3f950aa25d1fe8f2bcadbdae)), closes [iblai/iblai-platform#3106](https://github.com/iblai/iblai-platform/issues/3106)
* **e2e:** reopen mcp-05's Configure form until it shows the saved value ([52fdb87](https://github.com/iblai/os/commit/52fdb87d850d931a16114afd0a1762f2e69b4433))
* **e2e:** show the unavailable state when LLM usage returns 502, 429 or 503 ([632e2a9](https://github.com/iblai/os/commit/632e2a99ba973e2c342a4bcdf32c93fd865fb846)), closes [iblai/iblai-platform#3119](https://github.com/iblai/iblai-platform/issues/3119)
* **edit-agent:** cover the Prompts tab without a Study Prompt ([9f1ae8e](https://github.com/iblai/os/commit/9f1ae8e611ca2220890d5d8a4eade0e473a8c889))
* **extension:** end each test's open runs so no overlay heartbeat leaks ([6048fa8](https://github.com/iblai/os/commit/6048fa814f562ae381496baa51df49c24643746e))
* **sentry:** assert beforeSend is wired in both client inits ([dff8c11](https://github.com/iblai/os/commit/dff8c11e7d9430301226a25437d4ebab0ce64fe7))
* **sentry:** cover anonymous fn, synthetic stacks and course keys ([2cae429](https://github.com/iblai/os/commit/2cae429533f6579c490a03669043f76fd4b6381e))
* **sentry:** cover chat failure kind and the dropped duplicate ([44129b8](https://github.com/iblai/os/commit/44129b8e4c3619428ebb29caf87c5f8ecad0974d))
* **sentry:** cover the console-error fingerprint ([cb47fe0](https://github.com/iblai/os/commit/cb47fe075617b9c95e8b4279605a52a377c04b32))
* **sentry:** cover the edge config's fingerprint hook and console capture ([9c27945](https://github.com/iblai/os/commit/9c279453d120523444bee3b9a0f5601bc0a8abef))
* **sentry:** fail when the SDK adds a fixed word after users/ ([4d0be3d](https://github.com/iblai/os/commit/4d0be3d507dc2538e8dc112891d27a2d78c37e37))
* **sentry:** pin the ignored stream error and its wiring ([6ee9ad3](https://github.com/iblai/os/commit/6ee9ad35b209c0da695d014a574aeb9bcf652d60))

## [1.7.1](https://github.com/iblai/os/compare/v1.7.0...v1.7.1) (2026-12-11)

### Bug Fixes

* **release:** stop the app docs promising downloads that never shipped ([a56b1e3](https://github.com/iblai/os/commit/a56b1e3a9f6b225ea71a71e93f87c62d55ed52ff))

## [1.7.0](https://github.com/iblai/os/compare/v1.6.3...v1.7.0) (2026-12-10)

### Features

* **chat:** add the Approvals tab to agent settings on iblai-js 4.3.0 ([3aad844](https://github.com/iblai/os/commit/3aad8445a008c59b5c8adf9b42be09a5d9d931c9))

### Tests

* **chat:** add ApprovalsTab to the edit agent modal's tabs mock ([35e9dc4](https://github.com/iblai/os/commit/35e9dc4174443a6533190a4c4f661eea56457b5e))

## [1.6.3](https://github.com/iblai/os/compare/v1.6.2...v1.6.3) (2026-12-09)

### Chores

* move to @iblai/chrome-panel 1.3.0 ([41e3fbe](https://github.com/iblai/os/commit/41e3fbeff451db092f95cfa2f22b571c933aa7af))

## [1.6.2](https://github.com/iblai/os/compare/v1.6.1...v1.6.2) (2026-12-09)

### Bug Fixes

* **cowork:** let Enable Cowork alone decide ([0beb5d5](https://github.com/iblai/os/commit/0beb5d59443fdf6e57e6abc532c779296d14c84d))
* **cowork:** never offer client tools to a workflow's own agent ([b91c5b7](https://github.com/iblai/os/commit/b91c5b7b9620f9b66854deead229b058c765f243))

## [1.6.1](https://github.com/iblai/os/compare/v1.6.0...v1.6.1) (2026-12-09)

### Bug Fixes

* **chat:** lift the startup loader when Sign In Again opens ([1f78c56](https://github.com/iblai/os/commit/1f78c56893a25404a342271c5ca185de45a11e36))
* **chat:** spend-limit status without a timer, Sign In Again when an embed's sign-in expires ([5c6271b](https://github.com/iblai/os/commit/5c6271ba35c238bccb82eda641b7d38084a1d334)), closes [iblai/iblai-web-frontend#2326](https://github.com/iblai/iblai-web-frontend/issues/2326) [iblai/iblai-platform#3074](https://github.com/iblai/iblai-platform/issues/3074) [iblai/iblai-platform#3079](https://github.com/iblai/iblai-platform/issues/3079)

### Tests

* **chat:** cover Sign In Again's server render and a frame with blocked storage ([a4836c3](https://github.com/iblai/os/commit/a4836c381c5463ecb7f0c62cc1591bee3484f197))

## [1.6.0](https://github.com/iblai/os/compare/v1.5.0...v1.6.0) (2026-12-08)

### Features

* **embed:** relay credit exhaustion to the host page instead of opening a modal in the iframe ([5742462](https://github.com/iblai/os/commit/574246276760c91e14b5b6ac9a037540e966a088))

## [1.5.0](https://github.com/iblai/os/compare/v1.4.5...v1.5.0) (2026-12-08)

### Features

* certificates display page + profile component integration ([cff157e](https://github.com/iblai/os/commit/cff157e883cf0f8aae068da3acafd1efdc402c95))
* iblai-js bump 3.8.0 ([e400c4a](https://github.com/iblai/os/commit/e400c4a3170f320f0c5d0eac247db4d55f9fe98c))
* monetization on OS on progress ([d6b9353](https://github.com/iblai/os/commit/d6b93530f4686265e40d4488651dc3ae98473a90))
* monetization on OS on progress ([62160a7](https://github.com/iblai/os/commit/62160a7bc38844c6ba1d272c9ddb7a3917720db4))
* playwright tests update ([5cbe8bb](https://github.com/iblai/os/commit/5cbe8bb3fa1adbd8d34ecfb1bc8bcecb03c75486))
* **settings:** add Monetization sub-tab to agent settings ([a35c966](https://github.com/iblai/os/commit/a35c966bdde26c9891d9dad9ac0f7e5cce8d4fb0))
* **settings:** finance tab — Monetization, Billing and Cost for agent settings ([02723a7](https://github.com/iblai/os/commit/02723a7aaa0f5419a451a3b0ad9eed8965b89097))
* **ui:** show the SDK WorkspaceLoader skyline at app load ([215249a](https://github.com/iblai/os/commit/215249a2651f63d8dd872e29ccebc3eae65d7ba6))
* **ui:** show the SDK WorkspaceLoader skyline at app load > test coverage ([51b80fe](https://github.com/iblai/os/commit/51b80fe45bbf43b59ec6187ee157fd3638f77200))

### Bug Fixes

* **e2e:** e2e tests updated to say Starter plan rather than free plan ([05cc649](https://github.com/iblai/os/commit/05cc64909951c9af45287d58e9f3e2d35a68f8e4))
* **settings:** follow the SDK's move of in-chat model change to the LLM tab ([1129a5e](https://github.com/iblai/os/commit/1129a5eb0f1a334faac59bc87dd55b1e926d9ca1))
* **settings:** pass the Enable Cowork labels iblai-js 3.8.0 requires ([275f411](https://github.com/iblai/os/commit/275f4116aa0b35b43bfece2380b37014c74437d6))

### Chores

* **coverage:** skip the credentials re-export layout like its siblings ([03c2f8e](https://github.com/iblai/os/commit/03c2f8eb1c7d886a1d1517521529dea9c6ae64c8))
* cross-spawn vulnerability issue fixed ([c31f29b](https://github.com/iblai/os/commit/c31f29b3ecdce3d20f61679e5fef40dba1d4e6ca))

### Tests

* **config:** expect the skillsai host skillsUrl defaults to ([381429e](https://github.com/iblai/os/commit/381429e1733097d149f6f8d66b2fe316e93674b4))

## [1.4.5](https://github.com/iblai/os/compare/v1.4.4...v1.4.5) (2026-12-07)

### Bug Fixes

* guard the Drive scope against the bundle that actually loads ([bcfdaa6](https://github.com/iblai/os/commit/bcfdaa6e24f05bd970c102a9dd499d24a6adbc58))

### Chores

* move to @iblai/iblai-js 4.0.2 ([e166d05](https://github.com/iblai/os/commit/e166d0590b2dca3a76756e14914db342b3766d60))

### Tests

* close the holes in the Drive scope guard ([025dd8f](https://github.com/iblai/os/commit/025dd8f84c6ef8d43ee68404dc51638bc8686802))
* name the Drive guard for what it checks ([f231dcf](https://github.com/iblai/os/commit/f231dcf1c20c763830b1e040f40cb6eb1ed1711d))
* point the Drive guard at the package that holds the loader ([fe424c2](https://github.com/iblai/os/commit/fe424c2f83fe6b87c6e77558367946fff5f2f0b3))

## [1.4.4](https://github.com/iblai/os/compare/v1.4.3...v1.4.4) (2026-12-06)

### Chores

* drop the composer's dependency island ([4ffad8e](https://github.com/iblai/os/commit/4ffad8ead4f50a0eed43c7e6ca4a9bf23ec69b38))

## [1.4.3](https://github.com/iblai/os/compare/v1.4.2...v1.4.3) (2026-12-06)

### Chores

* drop the OS composer, which nothing renders any more ([21d258e](https://github.com/iblai/os/commit/21d258e8e2ab0db856891874f378b770d9bc8cf4))

### Documentation

* finish the composer citations the first pass missed ([6b14d2c](https://github.com/iblai/os/commit/6b14d2c93ad91fd760be651c288dd67e18d1cf31))
* stop the rules contradicting the skill they point at ([58e6fb1](https://github.com/iblai/os/commit/58e6fb1329e087e2827723f1025b46405a119094))

### Tests

* put back the query guards the hook rename dropped ([68095ef](https://github.com/iblai/os/commit/68095efdc7dcc6198d2f83ad4102407bb1497bdb))

## [1.4.2](https://github.com/iblai/os/compare/v1.4.1...v1.4.2) (2026-12-05)

### Chores

* **ext:** build the panel from @iblai/chrome-panel instead of vendoring it ([43a13dd](https://github.com/iblai/os/commit/43a13dd9552e9533b878737b8f696f2b1ca12243)), closes [iblai-web-frontend#2309](https://github.com/iblai/iblai-web-frontend/issues/2309) [#2308](https://github.com/iblai/os/issues/2308)
* **ext:** take the panel release that answers Stop in words ([4fc8e79](https://github.com/iblai/os/commit/4fc8e79dd810d0a77b8dabe6943f913fdad5b681)), closes [iblai/iblai-web-frontend#2311](https://github.com/iblai/iblai-web-frontend/issues/2311)
* **ext:** take the panel release that asks before a click it never read ([e087d1d](https://github.com/iblai/os/commit/e087d1d4a70de09e994d46d7db23fbbc0723472e)), closes [iblai/iblai-web-frontend#2315](https://github.com/iblai/iblai-web-frontend/issues/2315) [#2317](https://github.com/iblai/os/issues/2317)

### Tests

* **e2e:** mock both settings the client-tools gate now reads ([7114d09](https://github.com/iblai/os/commit/7114d09c8a9a833e697be10f33f0a2192354c172)), closes [#724](https://github.com/iblai/os/issues/724)
* **explore:** stop clicking inside a retried waitFor ([24d30b1](https://github.com/iblai/os/commit/24d30b18b33b0e32c0b3de38ea6e91251e2abcb7))

## [1.4.1](https://github.com/iblai/os/compare/v1.4.0...v1.4.1) (2026-12-05)

### Bug Fixes

* **product-tour:** start on the chat box step once it has loaded ([4f6887a](https://github.com/iblai/os/commit/4f6887a91d7b0ec3684fc8a4ad78331749d2fa1e))

### Tests

* **e2e:** chat with a real agent in the agent-ai launcher download journey ([6f01b18](https://github.com/iblai/os/commit/6f01b1847cef10fafed7ac4479ef6318260d4fa8))
* **e2e:** close the eval run menu with a click outside, not Escape ([48ec2db](https://github.com/iblai/os/commit/48ec2dbe67235260825a578c8f937f6ff0f4b51f))
* **e2e:** find the journey 79 chat box whether it is a textbox or a combobox ([1197ce4](https://github.com/iblai/os/commit/1197ce475e3dbf0cda31c059d733f222712f2e00))
* **e2e:** settle on the crawler dataset row instead of waiting for it to train ([16801b3](https://github.com/iblai/os/commit/16801b315e65a1e7f9bd305b7e8a94da5df966d6))
* **e2e:** wait for the Create Agent dialog before the journey 29 axe scan ([b9c5a00](https://github.com/iblai/os/commit/b9c5a00a4bf55953dc322cb564ba3b0d99033691))
* **e2e:** wait for the incognito confirm or toggle in journey 82 ([38e313d](https://github.com/iblai/os/commit/38e313d553b5315f82a2cdd31ad2e96c9521e595))
* **e2e:** wait for the settings refetch after saving voice call settings ([e64575e](https://github.com/iblai/os/commit/e64575ea55a8fc96f3029e36f5302f7aa447d78f))

## [1.4.0](https://github.com/iblai/os/compare/v1.3.0...v1.4.0) (2026-12-04)

### Features

* **chat:** gate Cowork on the agent, and offer the agent rich UI tools ([7353789](https://github.com/iblai/os/commit/735378954671cd9db8c9557b3307d666367f910b))
* **cowork:** hand the panel's turns to the platform agent ([90618c6](https://github.com/iblai/os/commit/90618c649663cbfa5f25224d10dbd4316b2a8823))
* **ext:** build the panel for any deployment from one profile file ([bc89167](https://github.com/iblai/os/commit/bc891673b9395cc028f3db52989ba6797348f0a2))
* **ext:** give up on a call when the agent does ([b2c3c90](https://github.com/iblai/os/commit/b2c3c90e0edee991324f8983ed3ee71bf5ef4ecf))
* **ext:** take a call's clock from when it was posted, and cover Stop ([51e689a](https://github.com/iblai/os/commit/51e689a7bb07f591cde4a930203d5763bc94892d))

### Bug Fixes

* **chat:** post tool results to the DM base URL ([25caa1c](https://github.com/iblai/os/commit/25caa1c3fed45501cf54e27c9af8a46d5a03f801))
* **chat:** send client tools on the agent flag alone ([f6fe955](https://github.com/iblai/os/commit/f6fe9558f1514413036652b05a5ba215086e4fd0))
* **chat:** supply the agent's client-tools flag to the chat ([9fee898](https://github.com/iblai/os/commit/9fee898c6ded2bd5b2b0337f911fea399aab192c))
* **cowork:** do not offer client tools to an agent that cannot run them ([aecb1fc](https://github.com/iblai/os/commit/aecb1fcaac04a6a02627bdc6c0de0706ea6a557a))
* **ext:** check Stop again after the tab lookup a call waits on ([74440e6](https://github.com/iblai/os/commit/74440e66c272da550810dcc5f2223899b59d14ba))
* **ext:** clear the relay's give-up timer once the lookup has answered ([dad8c2f](https://github.com/iblai/os/commit/dad8c2f3cc389a54d8fd117e17960752df6d68d1))
* **ext:** give a suppressed run an ending, and stop testing nothing ([3adb942](https://github.com/iblai/os/commit/3adb942fe917a9166b1ab2450e5df21d2cef48d5))
* **ext:** hold the page for no longer than the agent waits ([cd7b892](https://github.com/iblai/os/commit/cd7b8928f76a0549845cdf187b33a27fb66fdf49))
* **ext:** keep one tool set per turn, and attach before driving the page ([8292e34](https://github.com/iblai/os/commit/8292e341b27cb6e8316bbf6b67db62578282cc02))
* **ext:** let Stop reach the calls still waiting in the panel ([36e4ec6](https://github.com/iblai/os/commit/36e4ec6753dedccd802e7675edfbcd5fed5fa0af))
* **ext:** name what was given up on by the call, not by its turn ([ba336ef](https://github.com/iblai/os/commit/ba336ef9dd84dc3ee2211502b77a260fb3127325))
* **ext:** never let one tool call hold the panel session ([9f3e6a3](https://github.com/iblai/os/commit/9f3e6a339ade14c7b2e9f902adbb00d74bf19565))
* **ext:** re-check Stop before starting a run, and test what was untested ([5221ff3](https://github.com/iblai/os/commit/5221ff3ca94c2bba2a33fa88fbd05734574f3ad0))
* **ext:** run the agent's tool calls against the page one at a time ([6f7f635](https://github.com/iblai/os/commit/6f7f6355ddddc32bf5ada0627949b974906e5263))
* **ext:** say when the worker is gone, not just that something failed ([de9a0dc](https://github.com/iblai/os/commit/de9a0dc30261a4460380ca4524abc7fb8b5b7625))
* **ext:** take the overlay down when a paint was still in flight ([87fb88c](https://github.com/iblai/os/commit/87fb88c97195b7dd3dc47d511a8cac5e2d9e599c))
* **ext:** tell one step's calls from the next turn's ([38a5d3c](https://github.com/iblai/os/commit/38a5d3c5a90b3b0b3f5181f8e167ec671c61b014))
* **ext:** wait for the paint, and stop a run that was already stopped ([0f41d49](https://github.com/iblai/os/commit/0f41d49a3ed72cc04f27f5047b88496f36905255))
* **test:** clear the held console per test, and stop restoring it mid-test ([fa71640](https://github.com/iblai/os/commit/fa7164028ff437cd6764a8552a67c4ba8ac6f241))

### Reverts

* **ext:** take another session's brand refactor back out of this branch ([334d11f](https://github.com/iblai/os/commit/334d11fd0001b530b179aa4cf8b414bf193b8e77))

### Chores

* **deps:** raise the dompurify floor past the nested-form bypass ([677ce24](https://github.com/iblai/os/commit/677ce24bfae30b182847c956dc94cb0b6ed7eb42))
* **deps:** take the iblai-js release that carries the panel's turns ([020c276](https://github.com/iblai/os/commit/020c276f59a96d95c17dedcb60f7ba0adf7b6482)), closes [iblai/iblai-web-frontend#2300](https://github.com/iblai/iblai-web-frontend/issues/2300)
* **ext:** drop the half-landed brand files from this branch ([f4e7792](https://github.com/iblai/os/commit/f4e7792ec5bee299a7e6ec85b330458190a91a94)), closes [#726](https://github.com/iblai/os/issues/726) [#726](https://github.com/iblai/os/issues/726)
* **ext:** ship 1.1.24, and stop the new test leaking its session ([979dae0](https://github.com/iblai/os/commit/979dae0d96d231da07ba8ba827a29d9082501777))
* point .iblai-js-version at the version package.json pins ([3e4c225](https://github.com/iblai/os/commit/3e4c22575ba339d378ea9100736bb612f66acb53))

### Documentation

* **sdk:local:** warn that a package you have not rebuilt is copied stale ([8e71edc](https://github.com/iblai/os/commit/8e71edca75f0d588b9c668d3a5f512550a7215cc))

### Tests

* **e2e:** carry the session id through cw-08's scripted turn ([607eade](https://github.com/iblai/os/commit/607eadee597e277884a33dea94af0f289898159c))
* **e2e:** check the Cowork pill the panel actually renders (cw-04) ([9e9a0fd](https://github.com/iblai/os/commit/9e9a0fd0d796277d511b9485581e728ca23af66f))
* **e2e:** cover the Cowork pill a blocked agent leaves disabled (cw-04) ([b5bfa23](https://github.com/iblai/os/commit/b5bfa23fe10d5b1a003b98c2b213e3ce6f8f6279))
* **e2e:** give cw-08's turn a word of content ([ea2a766](https://github.com/iblai/os/commit/ea2a7665aaad023dac47f54b68e4de0ccebd3f1f))
* **e2e:** give journey 93's agent the client tools its panel needs ([b779eac](https://github.com/iblai/os/commit/b779eac7e00094c955b9106dbbccc403fb2a6de5))
* **e2e:** park cw-08, with what is known about it ([5f9114e](https://github.com/iblai/os/commit/5f9114e4431e3157e23247a813748e69ee889a79))
* **explore:** do not click inside a retried waitFor ([8fd37a3](https://github.com/iblai/os/commit/8fd37a3b166654f06bd72c5eff57ecdc09a384f9))
* **ext:** cover the panel's half of the client-tools contract ([48a08c1](https://github.com/iblai/os/commit/48a08c10097b0c668b82697de01da828b159eb4f))
* **ext:** cover what the turn's debugger session does ([95b0833](https://github.com/iblai/os/commit/95b0833bf5ff5c65aa54aa186852cf2ac9973e51))
* **ext:** do not assert a grouping that is a race by design ([9b01237](https://github.com/iblai/os/commit/9b01237c1cbc7704cf022b8d387ff812768cf0c2))
* **ext:** make the tab go away, and put the ungroup check back ([80c4cc8](https://github.com/iblai/os/commit/80c4cc8753695e1ea5787e5b13cf612f5635f9d1))
* **ext:** match the mock fetch's host by origin, and stop clicking in a waitFor ([8c2e9a9](https://github.com/iblai/os/commit/8c2e9a9563b13b21469585c7fcf2525e20b6e4e4))
* **ext:** wait for the overlay to come down rather than assume it has ([ac2f194](https://github.com/iblai/os/commit/ac2f194559187a2e831b45b42966064ed5a23ee6))
* **latex:** give the cache test room for the work it does ([81e1377](https://github.com/iblai/os/commit/81e137738e9117ba90929b55881ba851bf84aeab))
* **os:** expect the Cowork copy the settings tab actually renders ([ab5a386](https://github.com/iblai/os/commit/ab5a3866657a75b539d7bffdb34378c24303896b))
* **settings-modal:** hold console for the file, not one test ([8b9406d](https://github.com/iblai/os/commit/8b9406d054a972f4148507a2c236eb681578674b))
* **settings-tab:** follow the Cowork rename in the label assertion ([f5dbe0b](https://github.com/iblai/os/commit/f5dbe0bcf5fed0d043df0e0d693e3ab8a94b2343))
* **sidebar:** give this suite the room its 179 renders need ([1e58be9](https://github.com/iblai/os/commit/1e58be9e7c4fd005b5c26e01e9b64157fc5090ba))

### Build

* **deps:** add mermaid so the agent's diagrams can draw ([6112cae](https://github.com/iblai/os/commit/6112caeb236f5f5ce659f6c593d84b76678df29d))

## [1.3.0](https://github.com/iblai/os/compare/v1.2.2...v1.3.0) (2026-12-04)

### Features

* **panel:** open the extension for every organization and any agent ([20da859](https://github.com/iblai/os/commit/20da859f7d5cf6a3575f89c436247e9d54e01090))

### Bug Fixes

* **panel:** give a dead agent a way out, and pin what the change depends on ([06519e0](https://github.com/iblai/os/commit/06519e00836ac05ddb1319b3e09586218e5b44dd))

### Tests

* **e2e:** give journey 89's negative control a 300s budget ([e6c1778](https://github.com/iblai/os/commit/e6c1778784d3cc9e56253f871334ccc6ab2d72cf))
* **e2e:** make journey 89's reload guard fail closed ([e1af9a0](https://github.com/iblai/os/commit/e1af9a0f32608d3dc94e677cf259fbffc1ffb171))
* **e2e:** mark journey 89's chat document, not its about:blank ([19596b0](https://github.com/iblai/os/commit/19596b0acd8671474a40d803c16e1d6533cb938c))
* **e2e:** wait for journey 89's forced reload to commit ([dc5f3fd](https://github.com/iblai/os/commit/dc5f3fd2710aa137be48b2dcdce19275923b5189))
* **explore:** take every click out of a retried waitFor ([2c801d6](https://github.com/iblai/os/commit/2c801d61e3323cdc2d39edd0d9b8def98bf5474e))
* **latex:** give the cache test room for the work it does ([05f999f](https://github.com/iblai/os/commit/05f999f687d73c77a0bba45906fcad2633a718ae))

## [1.2.2](https://github.com/iblai/os/compare/v1.2.1...v1.2.2) (2026-12-04)

### Bug Fixes

* **tenants:** keep a bad stored tenants list from taking the app down ([50f05d5](https://github.com/iblai/os/commit/50f05d5d040aa210f6a7f54e8372bb835d6ae6f6))

## [1.2.1](https://github.com/iblai/os/compare/v1.2.0...v1.2.1) (2026-12-03)

### Chores

* **deps:** bump @iblai/iblai-js to 3.9.0 ([c361717](https://github.com/iblai/os/commit/c361717baf36e97ceb01f2749d559c1de56680e7)), closes [iblai-web-frontend#2301](https://github.com/iblai/iblai-web-frontend/issues/2301)

### Tests

* **e2e:** cover editing a Q&A pair from its pencil (EVAL-25) ([36f2a2b](https://github.com/iblai/os/commit/36f2a2b8ecff7a9c9fd656e1748b09c5b057330f))
* **e2e:** state journey 63's iblai-js 3.9.0 floor in the spec header ([9a38bf6](https://github.com/iblai/os/commit/9a38bf640c7e5ed81f8bcdfa4f10b1fb0b308d7f))

## [1.2.0](https://github.com/iblai/os/compare/v1.1.2...v1.2.0) (2026-12-03)

### Features

* **canvas:** open shared files from their link, run html pages safely and show code files as files ([a4cb63f](https://github.com/iblai/os/commit/a4cb63f7102895b4082b84bde5e6102fb12a10b5)), closes [iblai/iblai-platform#3000](https://github.com/iblai/iblai-platform/issues/3000)

### Tests

* **e2e:** make the virtual machine file journey reliable and number it 111 ([a33fd1b](https://github.com/iblai/os/commit/a33fd1bf7a27821b00016e6d61f2d8b7886d0d76))

### CI

* approving a pull request in GitHub sends the Duo push ([15b510d](https://github.com/iblai/os/commit/15b510dc427d51e9ccb54e066a215f0bc6959221))

## [1.1.2](https://github.com/iblai/os/compare/v1.1.1...v1.1.2) (2026-12-02)

### Chores

* **sdk:** a working loop for testing an unreleased SDK locally ([92b8f05](https://github.com/iblai/os/commit/92b8f05222a3c58c5babe744fa83fe6cc58a78c4))

## [1.1.1](https://github.com/iblai/os/compare/v1.1.0...v1.1.1) (2026-12-02)

### Bug Fixes

* **deps:** raise cross-spawn to 7.1 for GHSA-ghv9-86vm-4v8m ([46f94f8](https://github.com/iblai/os/commit/46f94f8970c52d20cf7f4b5ee816e59d6124da4c))
* **deps:** raise minimatch to 11.0.7+ and ws to 8.23+ for the audit gate ([1af901e](https://github.com/iblai/os/commit/1af901ea61965455b59d217110af72c743c6537b))

### Chores

* **deps:** bump @iblai/iblai-js to 3.6.0 ([8bb4620](https://github.com/iblai/os/commit/8bb46201010368902d15270e0e833696427f8080)), closes [#2993](https://github.com/iblai/os/issues/2993)

### Tests

* **e2e:** check spare unconnected steps leave the Preview run alone (wf-73) ([16a0812](https://github.com/iblai/os/commit/16a0812710d8324c4891a5f828177a8d0b001fce))
* **e2e:** cover the quieter workflow builder in the Workflows journey ([#2993](https://github.com/iblai/os/issues/2993)) ([9b2138b](https://github.com/iblai/os/commit/9b2138bafb07573c6e9852ada420a28b66e0f104))
* **e2e:** mark the Workflows journey covered on iblai-js 3.6.0 ([510801b](https://github.com/iblai/os/commit/510801bd01904479bf02f6a2aa60a257af478b28))
* **e2e:** use gpt-6-luna-pro for the journey 52 reasoning + tool call test ([186008e](https://github.com/iblai/os/commit/186008ec7a86d82ed82c0643f68330a9ab22532a))

### CI

* request a Duo approval with /approve [skip ci] ([2ed8c0e](https://github.com/iblai/os/commit/2ed8c0ea2d5646db3486b48360d4f0bd61b61519))

## [1.1.0](https://github.com/iblai/os/compare/v1.0.1...v1.1.0) (2026-12-01)

### Features

* **nav-bar:** add the Your Activity trophy and the phone Account sheet ([dcaf378](https://github.com/iblai/os/commit/dcaf378bf61332dcb36e9d2ca58a7d1593b719bd)), closes [iblai/iblai-platform#2765](https://github.com/iblai/iblai-platform/issues/2765)

### Bug Fixes

* **nav-bar:** keep the header buttons evenly spaced without Incognito ([bb22484](https://github.com/iblai/os/commit/bb224849fdb2730d03af70994113925c5e23e1b0))

### Chores

* **deps:** bump @iblai/iblai-js to 3.3.0 ([4255c7d](https://github.com/iblai/os/commit/4255c7de75d49612ad43e05bb9e577b0a4eb1780))

### Tests

* **e2e:** cover the header spacing and steady three stg1 failures ([8cab8d0](https://github.com/iblai/os/commit/8cab8d02655c96b8e6585591aa1db9c43050b38e))
* **e2e:** cover the Your Activity trophy and the phone Account sheet ([f2826f2](https://github.com/iblai/os/commit/f2826f2b0ac6c0fd88d80c050c8b1feb77700b7b)), closes [iblai/iblai-platform#2765](https://github.com/iblai/iblai-platform/issues/2765)

## [1.0.1](https://github.com/iblai/os/compare/v1.0.0...v1.0.1) (2026-11-27)

### CI

* add a release-candidate tag and image build for a PR ([ea8fa9f](https://github.com/iblai/os/commit/ea8fa9f3fef6a374ff1624b97600b1ccbf7bd04d))
* remove workflows unused for two months ([74efd57](https://github.com/iblai/os/commit/74efd57f31cec29330314c9ef2670a6cab4596bc))

## [1.0.0](https://github.com/iblai/os/compare/v0.211.0...v1.0.0) (2026-11-26)

### ⚠ BREAKING CHANGES

* **deps:** upgrade @iblai/iblai-js to 3.0.3 and drop the Tools tab

### Features

* **deps:** upgrade @iblai/iblai-js to 3.0.3 and drop the Tools tab ([c8e263b](https://github.com/iblai/os/commit/c8e263b3fc03451b299424a8c71c20f3d3add039))

### Bug Fixes

* **auth:** stop handing the edX JWT to the auth app on the URL ([7087403](https://github.com/iblai/os/commit/7087403640f8b6efa3bbc68121eeac69db20c25c))

## [0.211.0](https://github.com/iblai/os/compare/v0.210.1...v0.211.0) (2026-11-25)

### Features

* **os:** switch agent capabilities one by one and drop the Tools tab ([3bc1e73](https://github.com/iblai/os/commit/3bc1e73705c0802f6e500b967d1eb2c7f919375f)), closes [iblai/iblai-platform#2838](https://github.com/iblai/iblai-platform/issues/2838)

### Chores

* **deps:** take @iblai/iblai-js 3.0.0 for the agent capability switches ([869bc97](https://github.com/iblai/os/commit/869bc973ae1a996f735590105ff2d9032704d2fc)), closes [iblai/iblai-web-frontend#2274](https://github.com/iblai/iblai-web-frontend/issues/2274)

### Tests

* **e2e:** judge the MCP switch and grader setup saves by their responses ([d013a9c](https://github.com/iblai/os/commit/d013a9c1afd031d3cc67329c5d3f61decba06f2b))
* **e2e:** make journeys 66, 98 and 107 pass on the capability switches ([280cbcc](https://github.com/iblai/os/commit/280cbcc4152bb3ec62dd1becb035e1031723ba22))

## [0.210.1](https://github.com/iblai/os/compare/v0.210.0...v0.210.1) (2026-11-25)

### Documentation

* **e2e:** add journey 107 to the coverage map ([417b5e0](https://github.com/iblai/os/commit/417b5e019169b744726f70f66c32eb10b6f9c0c6))

### Tests

* **e2e:** show retry only on the newest answer, re-asking its question ([31c5bc3](https://github.com/iblai/os/commit/31c5bc309dfafcc1e1a7ca329365f88e215149ff))

## [0.210.0](https://github.com/iblai/os/compare/v0.209.2...v0.210.0) (2026-11-25)

### Features

* iblai-js bump to 3.1.0 ([88082f7](https://github.com/iblai/os/commit/88082f7829f6e9a7bd8ab6d95413a48acac65a5e))

## [0.209.2](https://github.com/iblai/os/compare/v0.209.1...v0.209.2) (2026-11-25)

### Chores

* **deps:** take @iblai/iblai-js 2.87.1 so Retry re-asks the right question ([cb12123](https://github.com/iblai/os/commit/cb12123b9fa27f5b5562981f73be814d6964f204))

## [0.209.1](https://github.com/iblai/os/compare/v0.209.0...v0.209.1) (2026-11-24)

### Chores

* remove OS chat files replaced by the SDK chat ([f5fda7a](https://github.com/iblai/os/commit/f5fda7a79dd78c5f6271ad30314a558a9f916951)), closes [#566](https://github.com/iblai/os/issues/566)

### Tests

* **e2e:** expect a finished turn's unfinished task to read "To do" ([1c3d42d](https://github.com/iblai/os/commit/1c3d42db0d60469f97f7c4eb0dcdbeef96d3c028))
* **e2e:** wait for the anonymous-access save in journey 82's setup ([3a18158](https://github.com/iblai/os/commit/3a181583e28c0d20a2a817780a0d65108c066d43))

## [0.209.0](https://github.com/iblai/os/compare/v0.208.0...v0.209.0) (2026-11-24)

### Features

* **ext:** a pointer that travels, and a tab group named after the run ([7b964b4](https://github.com/iblai/os/commit/7b964b406b63a3fb192337a9dc177f765ca59f3f))

### Bug Fixes

* **ext:** keep the overlay self-contained, and the ring honest ([80c4dc5](https://github.com/iblai/os/commit/80c4dc5060abf415e753ba022258c8c612c3471b))
* **ext:** keep the press count level, and ring where the pointer lands ([294cd5f](https://github.com/iblai/os/commit/294cd5ff7a41a2f35e7dd0a901bff83e15e52e6f))
* **ext:** make the pointer actually travel, and press only once it lands ([bfdb2fb](https://github.com/iblai/os/commit/bfdb2fbd256a85236791f20e11d39a0668b797ac))

### Tests

* **ext:** cover the page recorder ([7b7913f](https://github.com/iblai/os/commit/7b7913f974cce8489f50dea5630a80df2c878f4d))

## [0.208.0](https://github.com/iblai/os/compare/v0.207.3...v0.208.0) (2026-11-24)

### Features

* **panel:** name a tab switch in the review, not just in the skill ([b708968](https://github.com/iblai/os/commit/b708968389bdef14b2874f31b7cc62ee98fcb0ea))
* **recorder:** let a recording follow the person across tabs ([184d788](https://github.com/iblai/os/commit/184d788a77e1b4b55656f58b090f559d7bfd0b89))

### Tests

* **recorder:** cover the seven lines the gate found bare ([754686c](https://github.com/iblai/os/commit/754686c896e4d357f9da5055fa00b18e418702a5))

## [0.207.3](https://github.com/iblai/os/compare/v0.207.2...v0.207.3) (2026-11-24)

### Bug Fixes

* **panel:** stop the support link replacing the panel with a broken page ([d8f2fd8](https://github.com/iblai/os/commit/d8f2fd874be85a6247f92363e81f857b4d94e8c3))

### Chores

* **deps:** take @iblai/iblai-js 2.86.1 for the panel's support links ([a28b40e](https://github.com/iblai/os/commit/a28b40ec40a0211232dafbd57dc9b2b271d19a9a)), closes [iblai/iblai-web-frontend#2272](https://github.com/iblai/iblai-web-frontend/issues/2272)

## [0.207.2](https://github.com/iblai/os/compare/v0.207.1...v0.207.2) (2026-11-24)

### Bug Fixes

* open every remaining support link away from the panel ([6d7e827](https://github.com/iblai/os/commit/6d7e8270e777862153d43fbf77a506f497d5013c)), closes [#583](https://github.com/iblai/os/issues/583)

## [0.207.1](https://github.com/iblai/os/compare/v0.207.0...v0.207.1) (2026-11-23)

### Documentation

* lowercase demonstratives in UI Title Case ([cb5bb42](https://github.com/iblai/os/commit/cb5bb42dde77925ad51ae9bac60dcf63feaaa19e))

## [0.207.0](https://github.com/iblai/os/compare/v0.206.3...v0.207.0) (2026-11-23)

### Features

* **os:** open the Default Agent as the Assistant beside the page ([6139c0d](https://github.com/iblai/os/commit/6139c0d64fe4a4ca92358d71eddbfc0a60b121b8))

### Tests

* **e2e:** chat with the Assistant from every page that shows the header ([e3bd927](https://github.com/iblai/os/commit/e3bd9274ae37d1e8f9b2ce0c13dadd22d9633345))

## [0.206.3](https://github.com/iblai/os/compare/v0.206.2...v0.206.3) (2026-11-23)

### Bug Fixes

* **deps:** bump @iblai/iblai-js to 2.85.2 to recover from "Invalid session" ([990a851](https://github.com/iblai/os/commit/990a851773599fad98eb4cc117994031b0ea45b5))

### Tests

* **e2e:** cover the "Invalid session" recovery in journey 85 ([7845405](https://github.com/iblai/os/commit/78454051a6d715a45c561f533560da5e3c6f1f65))
* **e2e:** retry Escape until the Account dialog closes in journey 28 ([9fcc62d](https://github.com/iblai/os/commit/9fcc62de583fdaa46335d81841317ca52dd85e56))
* **e2e:** wait for the transcript, not the mic label, in voice-to-text ([0ba202a](https://github.com/iblai/os/commit/0ba202a9a5b4fd3648ad6fa17329c0b795c8f7fe))

## [0.206.2](https://github.com/iblai/os/compare/v0.206.1...v0.206.2) (2026-11-23)

### Bug Fixes

* **panel:** tell an admin when the platform refuses the browsing agent ([e2ad1bf](https://github.com/iblai/os/commit/e2ad1bfd785f614c470ccbf876f9b359ba44c083))

## [0.206.1](https://github.com/iblai/os/compare/v0.206.0...v0.206.1) (2026-11-23)

### Bug Fixes

* **panel:** correct what the unsupported screen claims, and measure the page ([6aea194](https://github.com/iblai/os/commit/6aea194fa992840f948219357e1a168e4bc8ede1)), closes [#699](https://github.com/iblai/os/issues/699)
* **panel:** tell an organization the browsing assistant cannot run there ([4ae79c4](https://github.com/iblai/os/commit/4ae79c443aa982b0009c3551b9397f09d2500c26))

### Tests

* **e2e:** say where the unsupported screen is tested, and why not here ([8720354](https://github.com/iblai/os/commit/872035458d5ffaca0b05c46f86d1d271d9dcd8e2))
* **panel:** measure the error page that picks between the panel screens ([d3d9ae0](https://github.com/iblai/os/commit/d3d9ae0da64127fb63d80bc1f162b31e002f089c))

## [0.206.0](https://github.com/iblai/os/compare/v0.205.3...v0.206.0) (2026-11-22)

### Features

* **ext:** sign out of the panel, and offer the button when sign-in stalls ([fc4bcb1](https://github.com/iblai/os/commit/fc4bcb1fb25033ad8e786665976b406a6fe68486))

### Bug Fixes

* **ext:** stop an abandoned sign-in from undoing the sign-out ([d097b51](https://github.com/iblai/os/commit/d097b51d3ea5672e498be4bda7f4b02053cca773)), closes [#698](https://github.com/iblai/os/issues/698)

### Tests

* **ext:** cover the two sign-in failures that are not this attempt's news ([eef9c45](https://github.com/iblai/os/commit/eef9c45f37de6ec57c4a76b067f2c4481851ac2d))

## [0.205.3](https://github.com/iblai/os/compare/v0.205.2...v0.205.3) (2026-11-22)

### Bug Fixes

* **panel:** give the review the app's own title and primary button ([989497f](https://github.com/iblai/os/commit/989497f0ba656a2b377c91889146b809a1e4194b))
* **panel:** keep a recorded step inside the panel, and ask nothing of an empty value ([12f4da0](https://github.com/iblai/os/commit/12f4da044d7e8970b15432194c68ffcbfdbdd4b7))
* **panel:** use the app's own checkbox, bin and heading casing in the review ([fefd417](https://github.com/iblai/os/commit/fefd4179170aa1ba61b08a93ae8d96d78e3950c3))

## [0.205.2](https://github.com/iblai/os/compare/v0.205.1...v0.205.2) (2026-11-20)

### Bug Fixes

* **deps:** bump @iblai/iblai-js to 2.84.1 for even Capabilities spacing ([bf8ec8c](https://github.com/iblai/os/commit/bf8ec8c749c54f663be2a2504933f846dda94da5)), closes [iblai/iblai-web-frontend#2267](https://github.com/iblai/iblai-web-frontend/issues/2267)

### Chores

* **claude:** add ui-review skill for measured before/after UI previews ([b4f8e32](https://github.com/iblai/os/commit/b4f8e3229036d5de2cb1d6ce0748bef0e58e6afb))

## [0.205.1](https://github.com/iblai/os/compare/v0.205.0...v0.205.1) (2026-11-19)

### Bug Fixes

* **safety:** delete Safety rows through safety-logs ([2f9ca9a](https://github.com/iblai/os/commit/2f9ca9a364ca4d1a1511a71ab737b4104ed37fad))
* **safety:** list every user's flagged prompts and Safety blocks ([a206d02](https://github.com/iblai/os/commit/a206d0261de3dc7cf3f0fbd78dc66bbdfaa1f9e5))

### Chores

* **deps:** bump @iblai/iblai-js to 2.74.0 ([071fc85](https://github.com/iblai/os/commit/071fc859a1c0007cec462a82ae5be5e38ee84baa))

### Documentation

* **e2e:** add journey 103 to coverage ([6affe10](https://github.com/iblai/os/commit/6affe109d178f0429be75d7bade0e0f66273672a))
* **e2e:** add journey 104 to the coverage map ([5692519](https://github.com/iblai/os/commit/5692519748a3e0d63ce141093bb7591877429656))

### Tests

* **e2e:** add saved-response helpers to the Safety tab page object ([fdff482](https://github.com/iblai/os/commit/fdff482ced8f300a1dc0658bc6fcadb2e0e87426))
* **e2e:** blocked messages show the saved response (journey 104) ([f93b258](https://github.com/iblai/os/commit/f93b2580d810d62461151659a1e7482a1b0b666f))
* **e2e:** drop the stale bindReopen call from the Edit Agent page object ([061261e](https://github.com/iblai/os/commit/061261eabfc7ef763def5ae47da7a4a2bbc747df))
* **e2e:** fix the moderation prompt locator and the cp-chat-02 session race ([9549b76](https://github.com/iblai/os/commit/9549b76dca142bdd0cc39463152a1e8d2ce15cd6))
* **e2e:** journey 103 flagged prompts from every user ([e8868aa](https://github.com/iblai/os/commit/e8868aa910f133c279325bb61326722400c94cc7))
* **safety:** cover flagged prompts requests, filter and delete routing ([9d60c6c](https://github.com/iblai/os/commit/9d60c6c9951736c255f9ddb814d438ba50aaa2d0))

## [0.205.0](https://github.com/iblai/os/compare/v0.204.2...v0.205.0) (2026-11-19)

### Features

* **panel:** offer Record a skill in the Cowork panel people actually see ([34188e3](https://github.com/iblai/os/commit/34188e331165aa0a1ececf274597768d985babbd)), closes [iblai/ibl-frontend#2265](https://github.com/iblai/ibl-frontend/issues/2265)

## [0.204.2](https://github.com/iblai/os/compare/v0.204.1...v0.204.2) (2026-11-19)

### Chores

* **deps:** take @iblai/iblai-js 2.82.1 for the redirect-crumb fix ([4a54b5f](https://github.com/iblai/os/commit/4a54b5f396146bffe685f04cdb7596082ea45470))

## [0.204.1](https://github.com/iblai/os/compare/v0.204.0...v0.204.1) (2026-11-19)

### Bug Fixes

* **panel:** name the organization that is not set up, and offer the way out ([fe2f892](https://github.com/iblai/os/commit/fe2f89242a28078fbe78845214a2f99b41ae638b))

### Chores

* **ext:** ship the skill recorder as 1.1.19 ([77c0b71](https://github.com/iblai/os/commit/77c0b71074009aa96f62cc1bc014ade479ab9624)), closes [#685](https://github.com/iblai/os/issues/685)

## [0.204.0](https://github.com/iblai/os/compare/v0.203.2...v0.204.0) (2026-11-19)

### Features

* **recorder:** capture what a person does, and shape it into a skill ([6aa8193](https://github.com/iblai/os/commit/6aa81932bca58068f78f14873c898c7e9b7b30ad))
* **recorder:** record what happens on the tab, through the panel's bridge ([ef05c5f](https://github.com/iblai/os/commit/ef05c5f010928b29a4e38171fab16ca81605b837))
* **recorder:** review a recording, then save it as the agent's skill ([b5bc8b6](https://github.com/iblai/os/commit/b5bc8b64f88165a20c989b337916fc5aa4e4bfce))
* **recorder:** start and stop a recording from the Cowork popover ([4f0fa03](https://github.com/iblai/os/commit/4f0fa03eef8e70eb4f21e8746f09bd7403172ea2))

### Documentation

* **e2e:** say where the recorder is tested, and why not here ([59167f7](https://github.com/iblai/os/commit/59167f72127421e4d3d29ffe4867446ce60a7e55))

## [0.203.2](https://github.com/iblai/os/compare/v0.203.1...v0.203.2) (2026-11-18)

## [0.203.1](https://github.com/iblai/os/compare/v0.203.0...v0.203.1) (2026-11-18)

## [0.203.0](https://github.com/iblai/os/compare/v0.202.2...v0.203.0) (2026-11-18)

### Features

* **os:** fit Code and Cowork to the models on this computer ([bc1a7db](https://github.com/iblai/os/commit/bc1a7db5dfb1d8f74a3a3a74b06f9ef6247a7c57))
* **os:** give the Code agent the screen when Cowork is on, and stream the local model for Cowork ([fd71a48](https://github.com/iblai/os/commit/fd71a48a78561ac7cbcae75c5b2941ed50beb13e)), closes [iblai/os#594](https://github.com/iblai/os/issues/594)

### Bug Fixes

* **ext:** type the extraparams attribute the panel passes to agent-ai ([d912421](https://github.com/iblai/os/commit/d9124213b0e07e40a41acbfcb01ba0a057cf8b40))
* **os:** adding fix for the cowork permissions ([d4d488d](https://github.com/iblai/os/commit/d4d488d95adff7c467e01e54bd69abdcc13ab624))
* **os:** bound a pending Cowork setup to ten minutes from the user's last step ([992589b](https://github.com/iblai/os/commit/992589bcafbcc046f9648b12e6f7231f7b3cb549)), closes [iblai/iblai-web-frontend#2170](https://github.com/iblai/iblai-web-frontend/issues/2170)
* **os:** fixes for the cowork permissions ([459a175](https://github.com/iblai/os/commit/459a175dcc83f33571e99286365f284f32aab7df))
* **os:** hide the Code pill in the phone apps for now ([8a04cb3](https://github.com/iblai/os/commit/8a04cb30aed2e3d9bf3a2d187038ae9bfaf8b9ce))
* **os:** keep Code answering with Cowork on, drop the "Cowork answers instead" toasts ([fe3baeb](https://github.com/iblai/os/commit/fe3baeb64a3373293c004b8d70182548b7bada00)), closes [iblai/iblai-web-frontend#2170](https://github.com/iblai/iblai-web-frontend/issues/2170) [iblai/iblai-web-frontend#2165](https://github.com/iblai/iblai-web-frontend/issues/2165)
* **os:** show a sign-in page in the iPhone app the way a browser does ([a65b8a3](https://github.com/iblai/os/commit/a65b8a30fc7cfabbf60485a63f8c58ebd8c3aec0))

### Chores

* **os:** move to @iblai/iblai-js 2.81.0 ([dcbdbb5](https://github.com/iblai/os/commit/dcbdbb5fe08f45ba8547bb7858d6249cf33ae88a))
* **tauri:** release app-v0.95.36 ([5da0392](https://github.com/iblai/os/commit/5da0392b8eff1ec83e63cd3b434a36a46aecfcd5))

### Documentation

* **e2e-tauri:** cowork-05 names the ten-minute resume window and its gates ([77cff76](https://github.com/iblai/os/commit/77cff76821ea5ee31dab6a5986fb42c3ca7f67a7))
* **e2e-tauri:** ledger checkpoints for on-device models and the phone sign-in page ([febc9e2](https://github.com/iblai/os/commit/febc9e24f212836b7fbb571881ae76ce41a6e0f7))
* **os:** an on-device model gets eleven screen tools, not ten ([90b24f0](https://github.com/iblai/os/commit/90b24f04ed4a12279e0f170ea85dec0301326076))

### Tests

* **os:** cover isTauriPhone outside the app, per platform, and without the OS plugin ([e020b65](https://github.com/iblai/os/commit/e020b65ba7b2e464071ba8155c40494c734b83bc))

## [0.202.2](https://github.com/iblai/os/compare/v0.202.1...v0.202.2) (2026-11-18)

### Bug Fixes

* **ext:** correct the recovery advice, and actually remove the local-build line ([3ee59ed](https://github.com/iblai/os/commit/3ee59eda3869bd4c57fc0aee7f4d9f0f8f2877b1))
* **ext:** document a recovery recipe that was actually run ([4ba8fa8](https://github.com/iblai/os/commit/4ba8fa804cff67aaa184b848a16c267520ac7840))

### Documentation

* **ext:** correct why the recovery recipe needs HEAD ([1cb738c](https://github.com/iblai/os/commit/1cb738c396b7b5aeff632565fa6fdee417e509ec))

## [0.202.1](https://github.com/iblai/os/compare/v0.202.0...v0.202.1) (2026-11-18)

### Chores

* iblai-js bumped to 2.82.0 ([6e4ffa2](https://github.com/iblai/os/commit/6e4ffa23a7a710fcda5c3d5b2e61de2ea38392da))

## [0.202.0](https://github.com/iblai/os/compare/v0.201.1...v0.202.0) (2026-11-18)

### Features

* **panel:** create the browsing agent on ibl.ai Pro ([a415e4e](https://github.com/iblai/os/commit/a415e4ea500249fb3bbb3bdbe872f8523b1470e9))
* **panel:** let the organization change, and follow it to its agent ([b955deb](https://github.com/iblai/os/commit/b955deb3ec286f00186413900547e328ede306db)), closes [#678](https://github.com/iblai/os/issues/678)
* **panel:** open the agent the organization chose for the browser ([11b58e2](https://github.com/iblai/os/commit/11b58e2306855eb35dfbed925b6a6fc4430225ab))
* **panel:** tell a member the panel needs setting up, instead of hiding it ([e2c6dd4](https://github.com/iblai/os/commit/e2c6dd49a8209648f6f0ddd2ad467ce673f8ce74))

### Bug Fixes

* **panel:** name the client, survive a deleted agent, and heed the review ([5227510](https://github.com/iblai/os/commit/5227510dff23a5eef335f813c5767f1421b2c374))

### Tests

* **e2e:** cover the panel offering no organization switch ([f449926](https://github.com/iblai/os/commit/f449926b784aa2279e2a5c8f68fc7a3c7d6e989a))
* **e2e:** prove the panel's profile menu opened, not that Log Out is in it ([4f734ad](https://github.com/iblai/os/commit/4f734ade05989d69a997f22d87d0f2d12e4cc24d))

## [0.201.1](https://github.com/iblai/os/compare/v0.201.0...v0.201.1) (2026-11-18)

### Bug Fixes

* **ext:** record the vendored version, and guard what has actually broken ([5b61857](https://github.com/iblai/os/commit/5b61857de06369bcf86ea50bfd0be216ab9a1b4a)), closes [iblai-platform#2680](https://github.com/iblai/iblai-platform/issues/2680)

### Chores

* **ext:** vendor agent-ai 2.15.1, built from main at last ([e683121](https://github.com/iblai/os/commit/e68312117f617de481420943e46e1e6cf5a6477e)), closes [iblai-web-frontend#2257](https://github.com/iblai/iblai-web-frontend/issues/2257)

### Tests

* **ext:** pin what the panel actually breaks on, and vendor from a release ([96a5b94](https://github.com/iblai/os/commit/96a5b94e7beb10902dc3726b76d555fd10e429c2)), closes [#ibl-chat-widget-container](https://github.com/iblai/os/issues/ibl-chat-widget-container)
* **ext:** tie the vendored bundle to a release, and to the behaviour ([d4ec10e](https://github.com/iblai/os/commit/d4ec10ee210c12c0daab48ce28c5c4167b1164f2))

## [0.201.0](https://github.com/iblai/os/compare/v0.200.1...v0.201.0) (2026-11-18)

### Features

* **create-agent:** open the create agent wizard ([49f7cfc](https://github.com/iblai/os/commit/49f7cfc66845cc8e5b90f591cfde0d5b5a8d7942))

### Bug Fixes

* **config:** point the latest-features banner at ibl.ai/updates ([bf54925](https://github.com/iblai/os/commit/bf54925c11178ecfee39c2eb2c5f74e95e659330))

### Refactors

* **edit-mentor:** let the agent tabs take an explicit agent id ([534126b](https://github.com/iblai/os/commit/534126bf7cc4eaf83d2a9b5925e8a51fda42b72d))

### Chores

* **deps:** take @iblai/iblai-js 2.78.0 ([e1c63c3](https://github.com/iblai/os/commit/e1c63c3e49ad1d875f7133003ec335f07bc3dbbb)), closes [iblai-web-frontend#2243](https://github.com/iblai/iblai-web-frontend/issues/2243)
* **deps:** take @iblai/iblai-js 2.79.0 ([37caf31](https://github.com/iblai/os/commit/37caf318869dbef87ca6ad232dff1d81ebd36554))

### Documentation

* **e2e:** update coverage ([2846e07](https://github.com/iblai/os/commit/2846e077f750fe31803de0d24821c3ca37a97761))

### Tests

* **e2e:** cover the banner link and the tenant row cursor ([c380ec4](https://github.com/iblai/os/commit/c380ec491336a06c0955b27ce6b8e09b23495313))
* **e2e:** drive agent creation through the wizard ([cd41e94](https://github.com/iblai/os/commit/cd41e94947363d845c62668f848eff73a8363911))
* **e2e:** follow the wizard's skills step and admins-only default ([1cb56cb](https://github.com/iblai/os/commit/1cb56cb05101de07005e6834fb1ba57a1dac5d79))
* **e2e:** target fields exactly after the SDK's new info buttons ([93a3af8](https://github.com/iblai/os/commit/93a3af856da0b9bc30afe971865973ded2a44f22))
* **e2e:** target the rich text editor's single textbox ([0e44e15](https://github.com/iblai/os/commit/0e44e1500ba5396a7e4b3788ec142db5136c93fd))

## [0.200.1](https://github.com/iblai/os/compare/v0.200.0...v0.200.1) (2026-11-18)

### Chores

* **ci:** add cargo-deny supply-chain gate for the Rust app (F4) ([b108423](https://github.com/iblai/os/commit/b108423677723d9683723c218c4e8869e49f91d2))
* **tauri:** release app-v0.95.35 ([09cd312](https://github.com/iblai/os/commit/09cd31212fc52a17d81e9fbad9079df150122492))

## [0.200.0](https://github.com/iblai/os/compare/v0.199.2...v0.200.0) (2026-11-18)

### Features

* **ext:** make the picker the auth app's chooser, with search ([2f706fb](https://github.com/iblai/os/commit/2f706fb6f45128202125bc3217daf5c07778d077)), closes [#F5F8FF](https://github.com/iblai/os/issues/F5F8FF)
* **ext:** pick the organization in the panel, not in a browser tab ([16ebc0c](https://github.com/iblai/os/commit/16ebc0cbf7b4222302057c6e36cea4c110593059))

### Bug Fixes

* **ext:** a failed page is a failure, and prove the copy timer ([6325632](https://github.com/iblai/os/commit/632563200c44b981f7734f71ddf27f57c17911ae))
* **ext:** a switch only counts when the chat actually moved there ([e7fbdbf](https://github.com/iblai/os/commit/e7fbdbf0a22f2dc20b2ddc36f5f7d0ca5ea00848))
* **ext:** a switch that did not land must not read as one that did ([f6bc6cb](https://github.com/iblai/os/commit/f6bc6cb8a8246f337416eb4777a26175b5b2414d))
* **ext:** focus the dialog, and name the organization it landed in ([e059d96](https://github.com/iblai/os/commit/e059d967692ef93226ea070341f1e5aa3ec6fdb8))
* **ext:** install the session before judging it, and tell empty from unreadable ([b05eeec](https://github.com/iblai/os/commit/b05eeec64505cbc6bb45948d9a0c8ce05e01e88d))
* **ext:** let "Setting…" be seen, and let the key speak for itself ([5b05da1](https://github.com/iblai/os/commit/5b05da191284019ec1506294cd706613d0a5d00a))
* **ext:** make the default control visible, and keep the keyboard in the dialog ([8b2d9ee](https://github.com/iblai/os/commit/8b2d9ee0550cecd7146130662d963dc6a96e1eb8)), closes [#e5e7eb](https://github.com/iblai/os/issues/e5e7eb)
* **ext:** say where a switch actually landed ([2f3c33f](https://github.com/iblai/os/commit/2f3c33fd12803ea6df293439a3c28505c66ab41c))
* **ext:** take the picker's review findings ([2732bdd](https://github.com/iblai/os/commit/2732bdd0b4f49757e1519e0634cd9aaa885cd6f5))

### Tests

* **ext:** cover the focus trap's own branches ([7b62f92](https://github.com/iblai/os/commit/7b62f92f65c716ff3614668e51eb08b228db14ca))

## [0.199.2](https://github.com/iblai/os/compare/v0.199.1...v0.199.2) (2026-11-17)

### Chores

* **deps:** bump @iblai/iblai-js to 2.77.0 for the reworked evals screens ([5fad8da](https://github.com/iblai/os/commit/5fad8dae9d6e75a21aed600cd1e77c9b8e736933)), closes [iblai/iblai-web-frontend#2250](https://github.com/iblai/iblai-web-frontend/issues/2250)
* **security:** ignore the unpatched picomatch advisory in pnpm audit ([bca734f](https://github.com/iblai/os/commit/bca734f8ca9419ea1125b13e093e9376ff74ffc0))

### Tests

* **e2e:** follow the reworked evals tab and benchmarks screens in journey 63 ([95279f7](https://github.com/iblai/os/commit/95279f7fa386acff13ac314af9157bf33e7e49d2))
* **e2e:** type into the prompt editor's textbox directly ([de060e1](https://github.com/iblai/os/commit/de060e179fdba500b517571fb548f7cec8fce89b))
* **e2e:** wait for both connector list refetches in mcp-05 ([1ee2fa4](https://github.com/iblai/os/commit/1ee2fa414eb07bc3e8886cb38f52155a992ea43f))

## [0.199.1](https://github.com/iblai/os/compare/v0.199.0...v0.199.1) (2026-11-17)

### Bug Fixes

* **product-tour:** keep the spotlight on its target when content loads around it ([5b5d633](https://github.com/iblai/os/commit/5b5d6331e9c5e3a72ce9e631945df815552a0f96))

## [0.199.0](https://github.com/iblai/os/compare/v0.198.7...v0.199.0) (2026-11-17)

### Features

* sidebar footer > playwright test update ([8798991](https://github.com/iblai/os/commit/87989910e95812123503bddc0d486ba54e368616))
* sidebar footer > playwright test update ([88435de](https://github.com/iblai/os/commit/88435dec6eef70d1197b2423c7131f116576c6d4))
* sidebar footer opens the full organization Account dialog, side tabs included ([2ce184c](https://github.com/iblai/os/commit/2ce184cdbe9925c8607f4580bf433e144d4e1f67))

## [0.198.7](https://github.com/iblai/os/compare/v0.198.6...v0.198.7) (2026-11-16)

### Tests

* **tauri:** point the on-device model journey at files that still exist ([7202bfe](https://github.com/iblai/os/commit/7202bfe6342f6b654b289f68acd580957c7892c2))

## [0.198.6](https://github.com/iblai/os/compare/v0.198.5...v0.198.6) (2026-11-16)

### Bug Fixes

* **ext:** move to another model when the organization has no key for one ([99bfc91](https://github.com/iblai/os/commit/99bfc91f52500591c991e469083654466546a834))
* **ext:** say why the tab marker never appeared, instead of nothing ([87019fe](https://github.com/iblai/os/commit/87019febefb2a303bc6be0fbab7d1aa174b12986))

## [0.198.5](https://github.com/iblai/os/compare/v0.198.4...v0.198.5) (2026-11-16)

### Chores

* **security:** clear the last six advisories, including the critical zip ([44b7e58](https://github.com/iblai/os/commit/44b7e584d9ba564ca3d10cbd7a60407ecfc77325)), closes [dependabot/#495](https://github.com/dependabot/os/issues/495)
* **tauri:** release app-v0.95.34 ([97d2388](https://github.com/iblai/os/commit/97d2388a3d79d161fc5240b0e387c64576d6fd89))

## [0.198.4](https://github.com/iblai/os/compare/v0.198.3...v0.198.4) (2026-11-16)

### Chores

* take the SDK that stops writing the profile to edX ([f2cec69](https://github.com/iblai/os/commit/f2cec696aa99fa10e8bdd69c482edc5fbe4b6562)), closes [iblai-web-frontend#2246](https://github.com/iblai/iblai-web-frontend/issues/2246)

## [0.198.3](https://github.com/iblai/os/compare/v0.198.2...v0.198.3) (2026-11-16)

### Bug Fixes

* **ext:** take back the tab marker a run that never ended left behind ([8798087](https://github.com/iblai/os/commit/8798087b6eee52661d43e6bf023a7ca908212401))

## [0.198.2](https://github.com/iblai/os/compare/v0.198.1...v0.198.2) (2026-11-16)

### Chores

* **security:** clear five of the fourteen open advisories ([4fb6f0b](https://github.com/iblai/os/commit/4fb6f0b2630a4e10e909bc221ee258417a7c0549))
* **tauri:** release app-v0.95.33 ([0bf818b](https://github.com/iblai/os/commit/0bf818b41a31f7b8ab1b73428d394cce1b9e64a3))

## [0.198.1](https://github.com/iblai/os/compare/v0.198.0...v0.198.1) (2026-11-16)

### Documentation

* say correctly why the auth app does not need our edX JWT ([e874dd9](https://github.com/iblai/os/commit/e874dd93676071423242a165e13b98fc721ccd00))

## [0.198.0](https://github.com/iblai/os/compare/v0.197.2...v0.198.0) (2026-11-16)

### Features

* send the edX calls through DM's proxy instead of the LMS ([61346f8](https://github.com/iblai/os/commit/61346f895ec939c488e4d9df62e0918d4f7778c4))

### Bug Fixes

* **safety:** ask for a real user in the flagged-prompts path ([39740f7](https://github.com/iblai/os/commit/39740f70cf721c7ba3f8d756ffba0c79e9848d80))

## [0.197.2](https://github.com/iblai/os/compare/v0.197.1...v0.197.2) (2026-11-16)

### Bug Fixes

* **extension:** stop forwarding the edX JWT on a tenant switch ([2e0db85](https://github.com/iblai/os/commit/2e0db8514ceb06af946e71ed92b1a9502e70a005)), closes [iblai-web-frontend#2236](https://github.com/iblai/iblai-web-frontend/issues/2236) [#2236](https://github.com/iblai/os/issues/2236)
* **ext:** keep the chooser's bootstrap token, drop only the panel's own ([5c01b62](https://github.com/iblai/os/commit/5c01b6282bf760e4954927806ba7a955be7f546e))

## [0.197.1](https://github.com/iblai/os/compare/v0.197.0...v0.197.1) (2026-11-16)

### Tests

* stop the canvas markdown test timing out by taking the cost off its clock ([3407c67](https://github.com/iblai/os/commit/3407c672eb7c619f32fe27c098d9c2ff0b8bd0ac))

## [0.197.0](https://github.com/iblai/os/compare/v0.196.0...v0.197.0) (2026-11-15)

### Features

* **ext:** say on the tab itself which page a run is driving, and group it ([8ffe759](https://github.com/iblai/os/commit/8ffe7591707db9f9895f65fdb39da045ff26a23f))

## [0.196.0](https://github.com/iblai/os/compare/v0.195.1...v0.196.0) (2026-11-13)

### Features

* plan picker, plan changes, SDK-owned subscription flow ([0c45a41](https://github.com/iblai/os/commit/0c45a41d7f925b7301fa25a4f6efb40de67af388))

### Chores

* release 0.194.1.patch-1 for test ([11c451e](https://github.com/iblai/os/commit/11c451e7d2ee60c193b32fc395be321c010859e7))

## [0.195.1](https://github.com/iblai/os/compare/v0.195.0...v0.195.1) (2026-11-13)

### Chores

* **deps:** bump @iblai/iblai-js to 2.71.1 ([a9e8fdd](https://github.com/iblai/os/commit/a9e8fdd01ffd76a948b9048359ddc3827093b3ac))

### Documentation

* **e2e:** record journey 46 drop and paste checkpoints in coverage ([05cfae2](https://github.com/iblai/os/commit/05cfae2b80e2e8a58cd044093022486af982be2d))

### Tests

* **e2e:** drop and paste respect Enable File Attachments (CAM-08..10) ([4455efb](https://github.com/iblai/os/commit/4455efb771c68fddd3331dc2e8140a982eb04989))
* **e2e:** let CAM-08 pass when the composer has no + menu ([7177c33](https://github.com/iblai/os/commit/7177c33fbabd610b4433c525c1c95834b8c26256))
* **e2e:** match only the In-App Chat attachments switch ([d4d675f](https://github.com/iblai/os/commit/d4d675f9c39d70b1ed55da163531ebc67cb0c0d7))
* **e2e:** retry the Web Search enable when the default tools land late ([a0b0988](https://github.com/iblai/os/commit/a0b09881152996361c8208cac63933e2a4289c35))

## [0.195.0](https://github.com/iblai/os/compare/v0.194.1...v0.195.0) (2026-11-13)

### Features

* **os:** adding workflows new nodes and improvements ([7a0cd7a](https://github.com/iblai/os/commit/7a0cd7ab5cb8f01f737323ce7ce69fd576586ec9))
* **privacy:** show the View Privacy Log button to people allowed to see it ([523d757](https://github.com/iblai/os/commit/523d7571c715a307b4f0659132181a48c3df2e49)), closes [#view_privacy_flags](https://github.com/iblai/os/issues/view_privacy_flags)

### Bug Fixes

* **os:** conflicts fixes ([b406753](https://github.com/iblai/os/commit/b406753150e8090d0ec5d66b265f2e7d3511dc28))

### Chores

* **deps:** bump @iblai/iblai-js to 2.70.0 ([fb19779](https://github.com/iblai/os/commit/fb1977956e4185edeb34aca3fa0fed4fd7bc6ba2))
* **deps:** bump @iblai/iblai-js to 2.73.1 ([a8b56a3](https://github.com/iblai/os/commit/a8b56a32350ff07d0f30545aaf6021637b26c758)), closes [iblai/iblai-web-frontend#2241](https://github.com/iblai/iblai-web-frontend/issues/2241)

### Tests

* **e2e:** aim the phone taps at measured, settled spots ([7d70f80](https://github.com/iblai/os/commit/7d70f80f326a5d15eb48b87c8fc0e5218e1e88e8))
* **e2e:** close the reopened MCP dialog with its button, not Escape (mcp-05) ([373eb09](https://github.com/iblai/os/commit/373eb09fc878e961360b0fd6458d087b1ccecd8f))
* **e2e:** cover PII and PHI Filtering and the Privacy Log on the agent Privacy tab ([dfe18e1](https://github.com/iblai/os/commit/dfe18e1ca6b1926f06306a05bc7d690f8b640622))
* **e2e:** find wf-59's banner line by its step id ([05df7a9](https://github.com/iblai/os/commit/05df7a990451d4e084727219c7d49d0fc9095480)), closes [iblai/iblai-web-frontend#2241](https://github.com/iblai/iblai-web-frontend/issues/2241)
* **e2e:** pick the next-day date from the phone date sheet in journey 49 ([bfc9c6e](https://github.com/iblai/os/commit/bfc9c6ebb134f3b0d172aa921037bdf5d1f1b318))
* **e2e:** run wf-59 without the SDK skip ([5a415b7](https://github.com/iblai/os/commit/5a415b758d4c613fa4f69dc58c374cbcf0aa9bcc)), closes [iblai/iblai-web-frontend#2241](https://github.com/iblai/iblai-web-frontend/issues/2241)
* **e2e:** steady the phone corner tap and gate wf-59 on the SDK version ([2a585d2](https://github.com/iblai/os/commit/2a585d208407c18e38a56930b7868135553a5f51)), closes [#3218](https://github.com/iblai/os/issues/3218)
* **e2e:** wait for the grader config refetch before editing after re-enable ([708f8df](https://github.com/iblai/os/commit/708f8df43b055396055b64961fb0dc866c58e972))

## [0.194.1](https://github.com/iblai/os/compare/v0.194.0...v0.194.1) (2026-11-11)

### Chores

* **deps:** take iblai-js 2.69.1 for the auth session gate ([f2e1393](https://github.com/iblai/os/commit/f2e1393829ca6800b31735832c9e08f0a1bbb711)), closes [iblai-web-frontend#2234](https://github.com/iblai/iblai-web-frontend/issues/2234)

## [0.194.0](https://github.com/iblai/os/compare/v0.193.1...v0.194.0) (2026-11-11)

### Features

* **embed:** generate an agent-ai snippet instead of 500 lines of our own ([6e5e505](https://github.com/iblai/os/commit/6e5e505afa55749f4fed1cc823a82d96a17b0206))

### Bug Fixes

* **embed:** put the chat's Close back in the generated snippet ([d818168](https://github.com/iblai/os/commit/d818168bcf0efc3020f2c83700987085d4afa47d))

### Chores

* **deps:** take vitest 4, and keep the suite green on it ([4142f1f](https://github.com/iblai/os/commit/4142f1f18d034d27a01a606a60b7a75c94af388c))
* **deps:** vitest 4.1.12, and settle the settings modal before teardown ([fdd4dd6](https://github.com/iblai/os/commit/fdd4dd667ab6fa54e2991b7a2998e49f1f74a084))
* **embed:** pin the agent-ai bundle that carries ssoprovider ([bced314](https://github.com/iblai/os/commit/bced314238e990cea1b9bdf09d3bafcf0b1fb5e3)), closes [iblai/iblai-web-frontend#2229](https://github.com/iblai/iblai-web-frontend/issues/2229)
* **tauri:** release app-v0.95.32 ([3e2d67b](https://github.com/iblai/os/commit/3e2d67b3db3891cd3c9dcf633e0ef189c7c2d237))

### Tests

* **embed:** assert Allow Full Screen as the attribute, not the old URL param ([df47f93](https://github.com/iblai/os/commit/df47f937493655030ecdfee499a8c0964d9db337))
* **embed:** assert the agent is small again, not 2px-identical ([868b297](https://github.com/iblai/os/commit/868b2976d45070ac3797ad3e3ca1282683b8de69))
* **embed:** follow the snippet's move to agent-ai in the e2e helpers ([57c3832](https://github.com/iblai/os/commit/57c383255fb210c7107cc57d8986079ca507ea69))
* **embed:** hand the real-snippet host its session instead of sending it to auth ([10dff76](https://github.com/iblai/os/commit/10dff767645090290dc0fe68018cc36cc1724b9e))
* **embed:** keep the panel baseline, and reopen after signing in ([0f1f325](https://github.com/iblai/os/commit/0f1f325737d961f5411c56a14f57850a2ba7c108))
* **embed:** measure the element that actually goes full screen ([7133940](https://github.com/iblai/os/commit/7133940c8740f5a320ff4ee4e8f9ce689940c99f))
* **embed:** register the real-snippet embed against the harness ([1d568bf](https://github.com/iblai/os/commit/1d568bf5139da687bdb87d7f09db9d2b8e78aa67))
* give two clock-bound tests room, and let a third finish its work ([65946b3](https://github.com/iblai/os/commit/65946b3b263b590c8b97dacd355c1c9f7211f31e))
* keep the syntax highlighter out of the test run ([ca2f3fe](https://github.com/iblai/os/commit/ca2f3fe3310d4ecd91df262ad0af18a8a10e7edc))

## [0.193.1](https://github.com/iblai/os/compare/v0.193.0...v0.193.1) (2026-11-11)

### Bug Fixes

* **csp:** allow S3 in frame-src so Retrieved Documents previews load ([f539976](https://github.com/iblai/os/commit/f539976a455dec7f65bf40c8101d6c6a7f3032ce))
* restore package version to 0.193.0 ([7ce31cb](https://github.com/iblai/os/commit/7ce31cb01776993018cdc0c3ba1d0e2f8a5f0fb0))

### Chores

* **deps:** bump @iblai/iblai-js to 2.68.1 ([e7376be](https://github.com/iblai/os/commit/e7376be0115fcc32bae7d63e7ff0638d258bb5da)), closes [iblai/iblai-web-frontend#2233](https://github.com/iblai/iblai-web-frontend/issues/2233)

### Tests

* **csp:** cover S3 and CSP_FRAME_HOSTS in frame-src ([cf9f23f](https://github.com/iblai/os/commit/cf9f23f353e20aed0938b9ea09bbd03fd2da3792))
* **e2e:** journey 102 for Retrieved Documents previews ([2e833e7](https://github.com/iblai/os/commit/2e833e72868a8af49df0c5d1ef0fa8f22e83a04e))

## [0.193.0](https://github.com/iblai/os/compare/v0.192.2...v0.193.0) (2026-11-10)

### Features

* **sidebar:** open Secrets and API as their own pages from the sidebar ([c30a9ff](https://github.com/iblai/os/commit/c30a9ffff357726287ab31b7dbb9fad95db8ca52))

## [0.192.2](https://github.com/iblai/os/compare/v0.192.1...v0.192.2) (2026-11-10)

### Bug Fixes

* send a standalone 401 to the auth app instead of minting from edX ([f6aa6af](https://github.com/iblai/os/commit/f6aa6af7221181787ea5e94eaf69a22157259c8a))
* stop calling the edX LMS for tenants, and refresh chat tokens instead of signing out ([f6da16b](https://github.com/iblai/os/commit/f6da16b4bec49d1f4db50eb9b478666298c187eb))
* stop forwarding the edX JWT to the auth app on a token refresh ([816f723](https://github.com/iblai/os/commit/816f72371e08747f356a7a87bc0cd57a5cf1ee19))

## [0.192.1](https://github.com/iblai/os/compare/v0.192.0...v0.192.1) (2026-11-09)

### Chores

* **deps:** take @iblai/iblai-js 2.67.3, which fixes an embed resuming a chat ([74c4b53](https://github.com/iblai/os/commit/74c4b535b6911fa6553acb5ae93655c9a7eaa950))

## [0.192.0](https://github.com/iblai/os/compare/v0.191.3...v0.192.0) (2026-11-09)

### Features

* **embed:** let a host open a specific chat session ([62f4b25](https://github.com/iblai/os/commit/62f4b25fc36e6347ef25a97d5cb0aafaa0c099b1))

## [0.191.3](https://github.com/iblai/os/compare/v0.191.2...v0.191.3) (2026-11-09)

### Bug Fixes

* **edit-agent:** open Edit Agent full screen on phones with underlined sub-tabs ([46f9d53](https://github.com/iblai/os/commit/46f9d53e28eb36f39a5d0c418a1b52bc15429890))

### Chores

* **deps:** bump @iblai/iblai-js to 2.67.0 and expect the evals empty state without table headers ([c646b48](https://github.com/iblai/os/commit/c646b48dbb3a2a31bdc6297a669119e592e7d4e0))

### Tests

* **e2e:** cover the Activity tabs on phones ([1a9df18](https://github.com/iblai/os/commit/1a9df187ebf4b99b70d76e7d81e2de35c884d96d))
* **e2e:** retry the sidebar expand as one step in the projects helper ([1e3e504](https://github.com/iblai/os/commit/1e3e50402a3dbe1b9d5d951e5806d9b68331218b))

## [0.191.2](https://github.com/iblai/os/compare/v0.191.1...v0.191.2) (2026-11-09)

### Refactors

* **settings:** answer "may I copy here" from storage, not the edX LMS ([b10edbd](https://github.com/iblai/os/commit/b10edbd98ab56417982c49913c1ad226f0fa995b))

## [0.191.1](https://github.com/iblai/os/compare/v0.191.0...v0.191.1) (2026-11-09)

### Bug Fixes

* **auth:** stop sending credentials on the SSO providers lookup ([0527340](https://github.com/iblai/os/commit/05273404ceb2e246bea5e36d0488d3c19298bb27))

## [0.191.0](https://github.com/iblai/os/compare/v0.190.3...v0.191.0) (2026-11-08)

### Features

* **os:** create agent to have rbac permissions for fields ([7ef7304](https://github.com/iblai/os/commit/7ef7304c67c9abc3926a3f76fd7158df7ad2f067))

### Bug Fixes

* **e2e:** read rlc-07's member token from storage, not the page request ([8e55dcd](https://github.com/iblai/os/commit/8e55dcd6262437c12e7536bb2588432130821a7d)), closes [os#630](https://github.com/iblai/os/issues/630)
* **e2e:** stop rlc-07 hanging on allHeaders until the test times out ([12eeadc](https://github.com/iblai/os/commit/12eeadc6bef7169eaf8913cdba8758377fbaa515))
* **os:** follow the SDK's Organizations item in the profile menu ([abf1297](https://github.com/iblai/os/commit/abf1297e829ae0c2f1621aec86ae5ae387347d80))

### Reverts

* **os:** keep the profile-menu specs and navbar as on main ([882a0b5](https://github.com/iblai/os/commit/882a0b5d67409656a60dd223e4ae88dd02808ccb)), closes [iblai-web-frontend#2211](https://github.com/iblai/iblai-web-frontend/issues/2211)

### Refactors

* **os:** use the SDK's Create Agent form ([6b84a41](https://github.com/iblai/os/commit/6b84a412eabae805d64fabd37959a032b6c826f5))

### Chores

* **deps:** bump @iblai/iblai-js to 2.66.1 ([7f2a5ba](https://github.com/iblai/os/commit/7f2a5ba41eac8d991c99e10ea290effca4b15004))
* restore .npmrc ([c40ccb8](https://github.com/iblai/os/commit/c40ccb810946ff87dfa1bc8b8dfc5ca3872442d0))

### Tests

* **e2e:** cover the Create Agent category search in journey 88 ([7031cdb](https://github.com/iblai/os/commit/7031cdbbfed755023b5d175d42ba53d7d850b86b))
* **e2e:** set the starting egress in journey 79 instead of relying on the default ([1c7574f](https://github.com/iblai/os/commit/1c7574fd2960d87d3b34a5f5c9ffb925587c4c80)), closes [iblai-dm-pro#2837](https://github.com/iblai/iblai-dm-pro/issues/2837)
* **os:** mount the field-permissions slice in the Create Agent singleton test ([76e2c48](https://github.com/iblai/os/commit/76e2c48a45727d544e8b86f22ebcb00b7feee8d2))
* **os:** renumber the create agent journey to 101 after the rebase ([c20e2a3](https://github.com/iblai/os/commit/c20e2a3ef065385803b997320a97f47ca63cff8a))

## [0.190.3](https://github.com/iblai/os/compare/v0.190.2...v0.190.3) (2026-11-07)

### Bug Fixes

* **e2e:** stop rlc-07 hanging on allHeaders until the test times out ([de079ca](https://github.com/iblai/os/commit/de079ca558f9ed90a4e77c8b064033eb5a632cde))
* **e2e:** wait for the VM network draft to hydrate, not just appear ([963a7fa](https://github.com/iblai/os/commit/963a7fa1de35707ca0f1683bd137bfaaa62ea0e8))

### Chores

* **deps:** bump @iblai/iblai-js to 2.66.0 and follow copy-agent across ([79429e0](https://github.com/iblai/os/commit/79429e08261ade0365ee600e459ff261b48d989e))

## [0.190.2](https://github.com/iblai/os/compare/v0.190.1...v0.190.2) (2026-11-06)

### Bug Fixes

* **logo:** add the organization logo version to the logo URL ([2e777a9](https://github.com/iblai/os/commit/2e777a9b1586f3692ce398adffdced7c5a7b0c34))

### Chores

* **deps:** bump @iblai/iblai-js to 2.63.0 ([d3fae11](https://github.com/iblai/os/commit/d3fae11a0953463fe4a5ffad6bb2249337ef21a4))

### Documentation

* **e2e:** add journey 100 to the coverage docs ([0c36517](https://github.com/iblai/os/commit/0c36517860dea458e9d1878783c88d7413bd61b8))

### Tests

* **e2e:** cover the sidebar logo refresh after an upload ([8ac00d5](https://github.com/iblai/os/commit/8ac00d520be1be9e8787af5c04e149ca7b722bb8))
* **logo:** cover the logo version ([1cfbc36](https://github.com/iblai/os/commit/1cfbc368e898b56653052f16d629db2c28e7aeb8))

## [0.190.1](https://github.com/iblai/os/compare/v0.190.0...v0.190.1) (2026-11-06)

### CI

* pin GitHub Actions to commit SHAs ([cd85749](https://github.com/iblai/os/commit/cd85749e3e49ded5964705b2f599689ffa963e16))

## [0.190.0](https://github.com/iblai/os/compare/v0.189.2...v0.190.0) (2026-11-06)

### Features

* **ext:** ship 1.1.11 with silent runs, batched form actions, longer retries and named rows ([e817524](https://github.com/iblai/os/commit/e817524b9703073a9ef894f7643d5276bf4896d8))

### Chores

* **deps:** bump @iblai/iblai-js to 2.65.3 for the panel turn and private-skill fixes ([a2281c6](https://github.com/iblai/os/commit/a2281c67a02ca339085f5121d2ac2c017ab31ec3))

## [0.189.2](https://github.com/iblai/os/compare/v0.189.1...v0.189.2) (2026-11-05)

### Bug Fixes

* **extension:** close five holes in the expired-session recovery ([8e45efe](https://github.com/iblai/os/commit/8e45efed1d04451daeb3cda8c74c34a0ad040243))
* **extension:** re-authenticate the panel when its session has expired ([46b747a](https://github.com/iblai/os/commit/46b747a1e45549706a46f1f2b5c9e056d42df92a))
* **extension:** ship the organization chooser, and let agent-ai know we own it ([fd906b3](https://github.com/iblai/os/commit/fd906b382b1185871ecf3deb82235fc947f8573a))

### Chores

* **ext:** vendor agent-ai 2.13.3 so the panel gets the chooser and expiry fixes ([1772176](https://github.com/iblai/os/commit/177217636b500c06ede63d5a673d27098d7371e8)), closes [iblai-web-frontend#2223](https://github.com/iblai/iblai-web-frontend/issues/2223) [#2223](https://github.com/iblai/os/issues/2223)

## [0.189.1](https://github.com/iblai/os/compare/v0.189.0...v0.189.1) (2026-11-05)

### Chores

* **deps:** take @iblai/iblai-js 2.65.2 ([89e7dc4](https://github.com/iblai/os/commit/89e7dc4dec999d14377dfcb2e297ab9e7c7b2f6e))

## [0.189.0](https://github.com/iblai/os/compare/v0.188.2...v0.189.0) (2026-11-05)

### Features

* **embed:** let an embedded app reach the organization chooser ([0d7b4e1](https://github.com/iblai/os/commit/0d7b4e15959174b909710e4a6b81c526d839d57c))
* **extension:** let the side panel reach the organization chooser ([fdb46ab](https://github.com/iblai/os/commit/fdb46abd7dd019d7dcfdd4f5b8096f8443ee8cda))
* **nav:** open the organization chooser in its own tab ([ae6bf4e](https://github.com/iblai/os/commit/ae6bf4e6e3046bee62f1060836824cf5c6b9ad8a))
* **nav:** send organization switching to the auth app ([feef47b](https://github.com/iblai/os/commit/feef47b85c7b19b197a311ca7546627646afc284))

### Bug Fixes

* **build:** drop a duplicate "files" key that broke every test ([11c5e0d](https://github.com/iblai/os/commit/11c5e0de090816117bb597e00ed951be103b5bf8))
* **deps:** drop three yalc paths that were never dependencies ([5aa3c3f](https://github.com/iblai/os/commit/5aa3c3f26930b54dbb7eac8858965b09001346b8))
* **layout:** keep the app shell <main> from scrolling in the mobile apps ([36cd284](https://github.com/iblai/os/commit/36cd284610e2f4243afc9280e758ec3798f964a5))
* **tauri:** stop the injected mobile CSS scrolling <main> and offset the status bar ([e2b7edb](https://github.com/iblai/os/commit/e2b7edbcec0ced51992a90ca1a51e19b12e31742))

### Chores

* **deps:** take @iblai/iblai-js 2.65.1, and return chat-input-form to main ([80d89d9](https://github.com/iblai/os/commit/80d89d9d37d11119c9fa2ae82f49eaced3903499))
* **tauri:** release app-v0.95.31 ([89da94d](https://github.com/iblai/os/commit/89da94d4d91bf950034e200f4d60226a7af3ba55))

### Tests

* **nav:** fix the tests the organization change invalidated ([b942c24](https://github.com/iblai/os/commit/b942c24a01bcdeeb28fb6f82d70677c71112a9b7))

## [0.188.2](https://github.com/iblai/os/compare/v0.188.1...v0.188.2) (2026-11-05)

### Bug Fixes

* **embed:** stop the switch branch swallowing other instructions ([c519c06](https://github.com/iblai/os/commit/c519c066e2676b774fa5a32d6ae50ade043ffffb))
* **embed:** switch organizations through /join, and only try once ([566d6b2](https://github.com/iblai/os/commit/566d6b2a70caa0d577408908509512d59b7b5a61))
* **tsconfig:** drop my duplicate "files" key after merging main ([ab0a6ba](https://github.com/iblai/os/commit/ab0a6bad34ea1c5d6d304cddb78051684b1e26eb))

## [0.188.1](https://github.com/iblai/os/compare/v0.188.0...v0.188.1) (2026-11-05)

### Bug Fixes

* **chat:** cancel the file-upload notification timer on unmount ([e308398](https://github.com/iblai/os/commit/e30839886b9775e5d7306e17534534c563e3d40e))
* **embed:** answer the embed's tenant-switch request in generated code ([a269fcb](https://github.com/iblai/os/commit/a269fcb9947f0d0b21f7a22943aed1c853109824))
* **embed:** drop an unreadable ibl-data, and close the timer-arming gap ([d022a92](https://github.com/iblai/os/commit/d022a921e49ca05396551944f346be978861222f))
* **tsconfig:** let the e2e configs the security test imports be typechecked ([bcf3136](https://github.com/iblai/os/commit/bcf31369bfe9e3a9620762e7d731f61a1617d17c))

## [0.188.0](https://github.com/iblai/os/compare/v0.187.2...v0.188.0) (2026-11-05)

### Features

* **e2e:** cover the User Limits billing tab and bump @iblai/iblai-js to 2.62.3 ([135e620](https://github.com/iblai/os/commit/135e6203d4c9c3cd6a3708e6e5e0398ca7f6aadd)), closes [iblai-web-frontend#2209](https://github.com/iblai/iblai-web-frontend/issues/2209) [iblai/iblai-platform#2598](https://github.com/iblai/iblai-platform/issues/2598)

### Tests

* **e2e:** judge the MCP row's no-badge state by name and retry every panel open ([ebf655c](https://github.com/iblai/os/commit/ebf655c0c8c1274d31713e463e158e4f9fdea266))
* **e2e:** keep the MCP panel helpers retrying through composer re-renders ([738c06c](https://github.com/iblai/os/commit/738c06c0127553f1ab3105bb51d052b227ed0920))
* **e2e:** leave an open "+" menu alone before looking for its trigger ([a3e9623](https://github.com/iblai/os/commit/a3e9623d42f4a00705cf4315def41f02081ccfd2))
* **e2e:** tighten the MCP menu helpers and scope the typecheck file list ([94d30bb](https://github.com/iblai/os/commit/94d30bb64ca80f97ce933caf2510de12f4a4563c))

### Build

* list the e2e Playwright configs in the typecheck project ([984da5b](https://github.com/iblai/os/commit/984da5be12eec52e46ccc3a7c1bb1108c9ec82cf))

## [0.187.2](https://github.com/iblai/os/compare/v0.187.1...v0.187.2) (2026-11-04)

### Bug Fixes

* **e2e:** install pnpm with npm, not corepack, in the e2e image ([b897e35](https://github.com/iblai/os/commit/b897e359556d6117c7e74e1f2d3c9abc7e6f4233))

### Chores

* **deps:** bump @iblai/iblai-js to 2.62.4 ([a2ffeb5](https://github.com/iblai/os/commit/a2ffeb5c83634a378d975bd64f230ea3e28c965e)), closes [iblai/os#614](https://github.com/iblai/os/issues/614) [iblai/ibl-frontend#2187](https://github.com/iblai/ibl-frontend/issues/2187)
* **deps:** bump @iblai/iblai-js to 2.62.5 ([37e1459](https://github.com/iblai/os/commit/37e14594137db07f675bce6a2da3690269088d10)), closes [iblai/iblai-web-frontend#2213](https://github.com/iblai/iblai-web-frontend/issues/2213)
* **e2e:** enable Chromium sandbox and update Playwright to 1.64.1 ([7bda319](https://github.com/iblai/os/commit/7bda319893fef2c2dda865ae7067d823e6d2abfb))
* **users:** drop the unused user metadata query ([d07054a](https://github.com/iblai/os/commit/d07054a7f7c5729812fb75ca4113620b3f7a065c))

## [0.187.1](https://github.com/iblai/os/compare/v0.187.0...v0.187.1) (2026-11-03)

### Chores

* **deps:** bump @iblai/iblai-js to 2.62.2 ([639b367](https://github.com/iblai/os/commit/639b367bb4ac02f44682f2e15cd65d6ce23fcd47))

## [0.187.0](https://github.com/iblai/os/compare/v0.186.0...v0.187.0) (2026-11-03)

### Features

* **edit-mentor:** pass the Discovery access labels to the settings tab ([b7b8ede](https://github.com/iblai/os/commit/b7b8ede5513224633cb1f781d1ff381d32a59460))

### Chores

* **deps:** bump @iblai/iblai-js to 2.62.1 ([dcacf62](https://github.com/iblai/os/commit/dcacf6254a01b7e921d22b064b80162c5965c0ce)), closes [iblai-web-frontend#2205](https://github.com/iblai/iblai-web-frontend/issues/2205)

### Tests

* **e2e:** add journey 99 for Discovery audience and catalog ([a27d313](https://github.com/iblai/os/commit/a27d3137808024db5872f2dba033cadcddcd5ae6))
* **e2e:** drive the redesigned Discovery controls in existing journeys ([7cdb59f](https://github.com/iblai/os/commit/7cdb59f51892ead0e71d2c3162fe63ef1551986d))

## [0.186.0](https://github.com/iblai/os/compare/v0.185.0...v0.186.0) (2026-11-02)

### Features

* unclutter the agent History conversation list ([68fc383](https://github.com/iblai/os/commit/68fc383824f5d048c4559176dc0bab2feaefff45))

## [0.185.0](https://github.com/iblai/os/compare/v0.184.1...v0.185.0) (2026-11-02)

### Features

* **os:** adding mcp to prompt box ([7491fcf](https://github.com/iblai/os/commit/7491fcfb389730c8db577b1fa15baaa6a026b574))

### Bug Fixes

* **os:** adding fix for pnpm lock ([77f6ff4](https://github.com/iblai/os/commit/77f6ff43cca4f542b92deb9cb0333e02bcdb3d90))
* **os:** adding fix for the e2e tests ([9b529ac](https://github.com/iblai/os/commit/9b529acd164f045f6b7293a48c9849debe6500a6))
* **os:** adding fix for the unit tests ([ccd9b67](https://github.com/iblai/os/commit/ccd9b67f8859be0731ef79618473749741629989))
* **os:** adding fix the playright test ([c208c91](https://github.com/iblai/os/commit/c208c91f26bfdacf593b17d3b43ff99441407043))
* **os:** fixes for the mcps ([cd025ed](https://github.com/iblai/os/commit/cd025ed1f4f0666c58abc2f5e685542f7996eeec))
* **os:** mcp fixes for the student and tenant ([4029a30](https://github.com/iblai/os/commit/4029a306b40892bae52d8bf2e948cc32f3b5eba3))
* **web-containers:** adding fix for the mcp connectors ([86f967d](https://github.com/iblai/os/commit/86f967df58c91f05ff7c1b90f686c33684c7fc0d))

### Chores

* **deps:** bump @iblai/iblai-js to 2.59.3 ([f2f09b7](https://github.com/iblai/os/commit/f2f09b7ac29f418fb12f09b309c3cc9eff8ef4c1))

### Documentation

* **e2e:** describe the localStorage metadata in the coverage records ([22184d9](https://github.com/iblai/os/commit/22184d999c69544fd27250c23b0a01edb587457f))

### Styles

* **e2e:** apply prettier to coverage.json ([a0acc51](https://github.com/iblai/os/commit/a0acc5191f662b21d0bf204c19dc356bcc740eb2))
* **skills:** apply prettier to startup-performance.md ([da8a958](https://github.com/iblai/os/commit/da8a95836626ea3badf7387b15f4742c5f6cbf00))

### Tests

* **e2e:** enable the accessibility menu through stored tenant metadata ([2e36035](https://github.com/iblai/os/commit/2e360355c594741392c5e7a33bab23513579740c))
* **e2e:** journey 78 reads Expires from the 4th column and expects a disabled Submit ([5846063](https://github.com/iblai/os/commit/58460631e7570ab476d9967a8f0a2b77c28a1c16))
* **e2e:** journey 86 keeps the accessibility flag through the tenant refresh ([ebbcd73](https://github.com/iblai/os/commit/ebbcd737ac0c2edb7b432299aa6a8a4bdfe083ba))
* **e2e:** read tenant metadata from localStorage in the observer helper ([f20d706](https://github.com/iblai/os/commit/f20d706c522e0aa23364559c31e993ff03fc9190))
* **e2e:** seed the stored user metadata name in journey 83 ([baa5323](https://github.com/iblai/os/commit/baa53234435f84619c362a64033630c6ad661b5c))
* **e2e:** wait for the embed's chat history before journey 82 types ([d63557b](https://github.com/iblai/os/commit/d63557bec5aeaf41731eb5f863ce0d0760c82bd4))

## [0.184.1](https://github.com/iblai/os/compare/v0.184.0...v0.184.1) (2026-11-02)

### Documentation

* **perf:** add a startup-performance skill so the load path stays unblocked ([92a14f1](https://github.com/iblai/os/commit/92a14f1d96302909b5f2bf6d657d5ade2618f14f))

## [0.184.0](https://github.com/iblai/os/compare/v0.183.1...v0.184.0) (2026-10-31)

### Features

* **tenant-metadata:** read tenant metadata from the tenant object ([009a62e](https://github.com/iblai/os/commit/009a62ef968d3e83c854ec742ccd7c4cbfec6016))
* **user-metadata:** read the current user's metadata from localStorage ([09d9192](https://github.com/iblai/os/commit/09d9192b92c7f94cac3eb4761a45a7c6dd28fdb7))

### Bug Fixes

* **e2e:** assert Create API Key Submit is disabled on a pristine form ([f8d55da](https://github.com/iblai/os/commit/f8d55da91bf336ab288277fa65561c2ef536692a))
* **e2e:** force accessibility_menu on the SDK platforms endpoint too ([a903146](https://github.com/iblai/os/commit/a9031463033f72b50f028ce83bd9340a2ae84c87))
* **e2e:** force tenant metadata for the cross-origin embed (journey 80) ([b781fe3](https://github.com/iblai/os/commit/b781fe3763a41fdd69c759a73cbca1c79caba323))
* **e2e:** make readStoredUserFullName survive the embed's navigation ([3111961](https://github.com/iblai/os/commit/31119619585af8e6e607beb97e87a1af4ceb6f1b))
* **e2e:** source the greeting name from user_metadata storage (journey 83) ([f80eb82](https://github.com/iblai/os/commit/f80eb828071666cb7c58e564798e509a46be96ae))
* **merge:** drop duplicate object keys from the main merge ([bf92486](https://github.com/iblai/os/commit/bf924868958499a6417cb3fbff53dd80c941c300))
* **rbac:** let anonymous viewers chat on anonymous-allowed mentors ([9f81ec0](https://github.com/iblai/os/commit/9f81ec0ab3839a2152e7b562798b35ac23ddf590))
* **rbac:** track whether the mentor permissions answer has arrived ([2f880dc](https://github.com/iblai/os/commit/2f880dc9d946ed145f5784a169fc717348ce7e88)), closes [iblai/ibl-frontend#2186](https://github.com/iblai/ibl-frontend/issues/2186)
* **tenant-metadata:** bump @iblai/iblai-js to 2.55.0 + repair tenant-metadata test mocks ([6dc06b9](https://github.com/iblai/os/commit/6dc06b9b2bcb61b84ebb9014385c28e76b8a0873))
* **tenants:** sync saved org metadata into localStorage on update ([c521a84](https://github.com/iblai/os/commit/c521a846fd190a6a55e15c8c6556ba351a101f27))
* **test:** type the useTenantObjectMetadata mock as its real return ([2516364](https://github.com/iblai/os/commit/2516364ea18f2662c0d1cdb9d093d9a970afeca9))

### Refactors

* **e2e:** harden tenant-metadata helpers from review ([ad81ae6](https://github.com/iblai/os/commit/ad81ae6a3324d6ec24a578f58a740c715a97fcf9))

### Chores

* **deps:** bump @iblai/iblai-js 2.55.0 -> 2.57.0 ([1a9303a](https://github.com/iblai/os/commit/1a9303afcd526829e907bf7be3e19c34a3e2fc77)), closes [iblai-web-frontend#2192](https://github.com/iblai/iblai-web-frontend/issues/2192)
* **deps:** bump @iblai/iblai-js 2.57.0 -> 2.58.1 ([4886d52](https://github.com/iblai/os/commit/4886d5257f0f3605d1dbd25292f4c645a23c306d))
* **deps:** bump @iblai/iblai-js to 2.59.0 ([880227b](https://github.com/iblai/os/commit/880227bfb9eaa54e496c63366ccdced407b5e610))
* **deps:** bump @iblai/iblai-js to 2.59.2 ([35b688a](https://github.com/iblai/os/commit/35b688acb08d5c98c113ba1674f121643f03e801)), closes [iblai/ibl-frontend#2201](https://github.com/iblai/ibl-frontend/issues/2201)
* **deps:** take @iblai/iblai-js 2.52.2, which makes the RBAC guard live ([1827837](https://github.com/iblai/os/commit/1827837b3b7f5fe572def49d3cf32a64c9232ee4))
* **security:** bump follow-redirects override to >=1.16.2 ([f6d932b](https://github.com/iblai/os/commit/f6d932b3ee242c346be47332bc228a723aae9f6f))

### Tests

* cover useStoredUserMetadata ([c07289d](https://github.com/iblai/os/commit/c07289dd4ae9a97b13f42fc55cfde6136d515b88))
* **e2e:** drive the product tour via the user_metadata localStorage key ([1e25f17](https://github.com/iblai/os/commit/1e25f170ae708a7ffb2eff65f83c90ec9a9c4a21))
* **e2e:** point the API-keys EXPIRES cell at the 4th column ([a06ae1b](https://github.com/iblai/os/commit/a06ae1b73375e59f8e9cd6a01d3522a4bf77c657))
* **e2e:** read tenant metadata from the persisted tenants list ([087adaa](https://github.com/iblai/os/commit/087adaa5df7f8eaa44f76f27654690832f2f96e3))
* **nav-bar:** add TransportEnum to the @iblai/iblai-api mock ([66499c9](https://github.com/iblai/os/commit/66499c97391f3fdb99faa8fed38948ad4f2de877))

## [0.183.1](https://github.com/iblai/os/compare/v0.183.0...v0.183.1) (2026-10-30)

### CI

* **pr-gate:** say what the e2e run found in the merge box, linked to it ([702be85](https://github.com/iblai/os/commit/702be85f527a6af70020358622d38d7bb450e6ed))

## [0.183.0](https://github.com/iblai/os/compare/v0.182.2...v0.183.0) (2026-10-30)

### Features

* **create-agent:** add a Save button to the prompt popup ([8e2d566](https://github.com/iblai/os/commit/8e2d5669104e49f56b189a54d3b7f5ab6799b42d))
* **embed:** move the user profile next to the Close button ([3123f59](https://github.com/iblai/os/commit/3123f5907ebc41a1dbe1290df9d82187caddb847))
* **settings:** pass the Allowed File Types labels to the agent settings tab ([2bd736c](https://github.com/iblai/os/commit/2bd736ccabef6b849b044f66a959a44cab599d36))
* **settings:** pass the Context Limits labels to the agent settings tab ([8115815](https://github.com/iblai/os/commit/8115815707e6b9819ba90c7496febbfc4fa2687c))

### Bug Fixes

* **e2e:** wait on the proxied user-metadata path in journey 83 ([3387046](https://github.com/iblai/os/commit/33870460801176068997198827465f9766b073bd))
* **e2e:** wait on the proxied user-metadata path in the product tour helper ([79d9b41](https://github.com/iblai/os/commit/79d9b41c0c9fb39b22370f4d709918fe8339ac2c))

### Chores

* **deps:** bump @iblai/iblai-js to 2.52.0 ([9577be0](https://github.com/iblai/os/commit/9577be0b405865551fa0173639166da8d1fdc350))
* **deps:** bump @iblai/iblai-js to 2.53.0 ([3277859](https://github.com/iblai/os/commit/327785939d489d73a0e6e1771fd73af2375b5fa0))
* **deps:** bump @iblai/iblai-js to 2.56.0 ([f4393dc](https://github.com/iblai/os/commit/f4393dca6d316a1ea4fe34676fd68b6300a9878c)), closes [iblai/iblai-web-frontend#2189](https://github.com/iblai/iblai-web-frontend/issues/2189)
* **deps:** bump @iblai/iblai-js to 2.59.0 ([e1354bb](https://github.com/iblai/os/commit/e1354bb95a0da12d68d98c57ce3c2a7990d1feb1)), closes [iblai/iblai-web-frontend#2195](https://github.com/iblai/iblai-web-frontend/issues/2195)

### Documentation

* **e2e:** add aft-07 to the coverage records ([cceecad](https://github.com/iblai/os/commit/cceecad757f3c758835085364f104292937510fd))
* **e2e:** record [#2528](https://github.com/iblai/os/issues/2528) checkpoints in coverage ([dee255b](https://github.com/iblai/os/commit/dee255b7d4be38e66cec033564c5c49cd882d24c))
* **e2e:** record [#2758](https://github.com/iblai/os/issues/2758) checkpoints in coverage ([6c099c5](https://github.com/iblai/os/commit/6c099c536f61d2138e74e8e7fcd78719dd3f6a96))

### Tests

* **create-agent:** cover the prompt popup Save button ([0c897f7](https://github.com/iblai/os/commit/0c897f701e5aba70c330a0ed72ec1dc96d2da23c))
* **e2e:** add embed profile placement checks to journey 80 ([c0c3d6a](https://github.com/iblai/os/commit/c0c3d6acb26576f7ce4d5c3ece5a33380d7a12f1))
* **e2e:** add prompt popup Save checks to journey 88 ([d4a197c](https://github.com/iblai/os/commit/d4a197cbafcbe12d2b52c71cfe08559c10352d25))
* **e2e:** add the allowed file types journey ([41c7837](https://github.com/iblai/os/commit/41c78379b585fd044642b9dd59dbaf514e7a5db5))
* **e2e:** cover the refused-file toast and allowed-types dialog ([cf04b94](https://github.com/iblai/os/commit/cf04b947b3f215be7b450b24e01f9d759af18c11))
* **e2e:** cover the share-link websocket frame in journey 97 ([5465e34](https://github.com/iblai/os/commit/5465e34f966412f9d79f0c92b6432d0002bbbe3e))
* **e2e:** fail Read Aloud only past 30s and annotate a slow first audio ([42c905b](https://github.com/iblai/os/commit/42c905b68fcb49960f1ac6aa3aefeae2e60d4cd6))
* **e2e:** follow the tenant show_help flag in the embed profile menu check ([e2090a5](https://github.com/iblai/os/commit/e2090a5c25fd9ae779c66a8e74cad0d70c9cec70))
* **embed:** cover the nav bar profile position ([7088ea4](https://github.com/iblai/os/commit/7088ea41c1e75e241815cc4a7b8a02e671c856e2))
* **nav-bar:** add TransportEnum to the @iblai/iblai-api mocks ([ebc54ce](https://github.com/iblai/os/commit/ebc54ce4e5fd122137943bfcfca22801e1e8d0c2))

## [0.182.2](https://github.com/iblai/os/compare/v0.182.1...v0.182.2) (2026-10-27)

### Bug Fixes

* **os:** adding fix for the playwright tests for workflows ([391e1e8](https://github.com/iblai/os/commit/391e1e8bc31afff3867c8bac8885278d6f4b699c))
* **os:** adding fixes for workflows ([c3f9687](https://github.com/iblai/os/commit/c3f9687af4700520b4e5436a004f0b369d40cd63))
* **os:** adding security audit fixes ([bfa596e](https://github.com/iblai/os/commit/bfa596e532fff48e66d695747f42a87206093d09))
* **os:** bump version for sdk ([a012ef1](https://github.com/iblai/os/commit/a012ef1a7663e17421fff7c87e222da6dcf44302))

## [0.182.1](https://github.com/iblai/os/compare/v0.182.0...v0.182.1) (2026-10-27)

### Bug Fixes

* **os:** adding claude review fixes ([8bbeb56](https://github.com/iblai/os/commit/8bbeb56bd01f914318c2dbc381fb06768d632a1e))
* **os:** adding fix for the claude review ([54877ba](https://github.com/iblai/os/commit/54877bacc018ab748438e8766f8d0dd8364577c9))
* **os:** adding fix for the code pill ([cb30f6d](https://github.com/iblai/os/commit/cb30f6d79278548969deb87369c41a6c09c85e0a))
* **os:** adding fix for the security audit issues ([723bce1](https://github.com/iblai/os/commit/723bce1d45087babc332555d68e23dce7959c810))
* **os:** adding fix for the unit test coverage ([0b9a20f](https://github.com/iblai/os/commit/0b9a20fa5f6decf176c23421be1e4345f42c197b))
* **os:** adding fixes for mac app and sdk bump ([8653aee](https://github.com/iblai/os/commit/8653aee622e1ede7eabc178c2763832759965929))
* **os:** adding fixes for the auto mode and agent categories to 4 ([efc6704](https://github.com/iblai/os/commit/efc6704ff0ef69bbb223e32bda703953aced65c5))
* **os:** fixes for security audit ([39b36d0](https://github.com/iblai/os/commit/39b36d0ef28f4c70cbc20ce116f280051b8f4f68))
* **os:** fixes for the audit ([0990110](https://github.com/iblai/os/commit/0990110bc2539d870650763bcb0c14891a013f0f))
* **os:** security audit fixes ([260ed62](https://github.com/iblai/os/commit/260ed62e6ab96679b1659571f0055e31a4d649c1))
* **os:** take the 2.45.1 host half, drop the parity test, correct the ledgers ([46b59c7](https://github.com/iblai/os/commit/46b59c7bc89d9c0bdbe5807354da3eb15ff784b3))

### Chores

* **tauri:** release app-v0.95.30 ([c1273df](https://github.com/iblai/os/commit/c1273dfa92bab4f7c611aae80e07955eb3537ead))

## [0.182.0](https://github.com/iblai/os/compare/v0.181.2...v0.182.0) (2026-10-26)

### Features

* **ext:** drop the step and token caps for a 200-minute limit, retry failures, ship 1.1.10 ([7da79ee](https://github.com/iblai/os/commit/7da79ee33261edd212882b988148a6d7a60f1efb))

## [0.181.2](https://github.com/iblai/os/compare/v0.181.1...v0.181.2) (2026-10-26)

### Bug Fixes

* **embed:** don't register the service worker inside an iframe ([da4e55f](https://github.com/iblai/os/commit/da4e55fdbd4ddedffbbdd8f7784b11a1dff18e81))

## [0.181.1](https://github.com/iblai/os/compare/v0.181.0...v0.181.1) (2026-10-26)

### CI

* request a prod-images release after each image build ([453cde8](https://github.com/iblai/os/commit/453cde813761bd61f46450718ad157a5aba1abbc))

## [0.181.0](https://github.com/iblai/os/compare/v0.180.0...v0.181.0) (2026-10-24)

### Features

* **mentor:** skills tab becomes a thin wrapper over SDK AgentSkillsTab ([6bd334f](https://github.com/iblai/os/commit/6bd334febd7ad30bfa2cd4e4ad3c8ba5bd681739))

### Bug Fixes

* **layout:** stop html/body overscroll so iOS swipes can't shift the app ([2b1266a](https://github.com/iblai/os/commit/2b1266a3809c7df5419561ee0624d573a9ad061b))

### Styles

* prettier-format CHANGELOG bullets ([0ff9d84](https://github.com/iblai/os/commit/0ff9d84d54d95fea61d02b604f95cd6392ee8cc2))

### Tests

* **e2e:** assert no overscroll on chat at iPhone 14 viewport (mob-09, [#121](https://github.com/iblai/os/issues/121)) ([284139d](https://github.com/iblai/os/commit/284139dd5316dd07feeb88c37682b4d59a33c932))
* **e2e:** cover the embed profile view (show-user-profile) ([669f8fb](https://github.com/iblai/os/commit/669f8fb268c8f43dd6268830594547f2ab0725ba))
* **e2e:** pin Skills tab behaviour before the SDK swap ([ec3fdde](https://github.com/iblai/os/commit/ec3fdde0ce3a6ee2d8cf71ea5947468d626a5bb3))
* pin the html/body overscroll rule ([#121](https://github.com/iblai/os/issues/121)) ([988cfe3](https://github.com/iblai/os/commit/988cfe36e1420b3c024f4a4ef2b095639d3e09a3))

## [0.180.0](https://github.com/iblai/os/compare/v0.179.1...v0.180.0) (2026-10-23)

### Features

* read the panel's enable-cowork flag, bump iblai-js to 2.49.1 and agent-ai to 2.13.2 ([7e1ec55](https://github.com/iblai/os/commit/7e1ec557f9c777eb2f99a817a9db4f6feacd2052))

### Chores

* **deps:** audit fixes: next 15.5.28, @sentry/nextjs 10.75.2, vite 8.3.5, three override floors ([2ae6565](https://github.com/iblai/os/commit/2ae6565ab0ed4c01c5207ec6288cc665746da2ed))
* **ext:** bump Chrome extension to 1.1.9 ([5147597](https://github.com/iblai/os/commit/51475975b05b8006f474472b1c43709311088596))

## [0.179.1](https://github.com/iblai/os/compare/v0.179.0...v0.179.1) (2026-10-23)

### Chores

* iblai-js bump to 2.50.0 ([53d0685](https://github.com/iblai/os/commit/53d06859ef699892d32c36744ec9dc18a4552f81))

## [0.179.0](https://github.com/iblai/os/compare/v0.178.0...v0.179.0) (2026-10-23)

### Features

* **settings:** pass the admin-visibility note and confirmation labels to the SDK tab ([f64ceac](https://github.com/iblai/os/commit/f64ceacd1c3823d6b8760d9cbd3ca47b18ecb5a8))

### Documentation

* **e2e:** add journey 76 sem-08 and sem-09 coverage checkpoints ([680dd33](https://github.com/iblai/os/commit/680dd334bc26c2e695eae02c4b5e724c3906216d))
* **e2e:** add journey 95 coverage checkpoints ([ff76306](https://github.com/iblai/os/commit/ff76306325060ea4bbbcc951d5b4f186c867a4db))
* **e2e:** add sess-05 and sess-06 coverage checkpoints ([3914723](https://github.com/iblai/os/commit/3914723251510dfdf2f8880cff728ad4da233419))

### Tests

* **e2e:** confirm the admin-visibility dialog in journeys 13 and 64 ([76f3bcf](https://github.com/iblai/os/commit/76f3bcfe43c08868bc81b36eb761f5b7f4ed2fd8))
* **e2e:** cover the Explore Agents scroll-down and back-up toggle ([cf53a39](https://github.com/iblai/os/commit/cf53a39f7e8a96fee981936a35764ec2b397dbef))
* **e2e:** journey 95 covers the admin-visibility note and confirmation ([60de8c5](https://github.com/iblai/os/commit/60de8c5f302ec8dc7159df46cb1338f4035fe0fc))
* **e2e:** start-chat failures toast the backend's message, not the raw error ([df5a996](https://github.com/iblai/os/commit/df5a996ca9923dc6577a38cddffdca670b729cbb))

### Build

* **deps:** bump @iblai/iblai-js to 2.49.2 ([b7430ba](https://github.com/iblai/os/commit/b7430ba7800505b1e5d93e54eeeaeb82c30b93e2)), closes [iblai/iblai-web-frontend#2176](https://github.com/iblai/iblai-web-frontend/issues/2176)

## [0.178.0](https://github.com/iblai/os/compare/v0.177.0...v0.178.0) (2026-10-23)

### Features

* **desktop:** save downloads through the desktop app when available ([1f06407](https://github.com/iblai/os/commit/1f06407791d89fa59a2e857fdd18867ea952df9f))
* **tauri:** save chat files through the native save dialog ([26cd939](https://github.com/iblai/os/commit/26cd9392c4cd092ed7e0d6174909afd9a6b279fd))

### Bug Fixes

* **sidebar:** export the whole chat in Text or Excel ([c596e1a](https://github.com/iblai/os/commit/c596e1a8d6109cbbbe46e17e8e02f0a0c02be9e2))

### Chores

* **tauri:** release app-v0.95.29 ([2beec72](https://github.com/iblai/os/commit/2beec72e225f660cfc0f270e336ab3f1ffe8bfc4))

### Documentation

* **e2e:** update coverage for journey 94 ([a7929cb](https://github.com/iblai/os/commit/a7929cbcbf2e5269b323fe12fc1e0f1366ffdc3e))

### Tests

* **e2e:** cover chat download formats and whole-chat sidebar export ([16e13f0](https://github.com/iblai/os/commit/16e13f016e10e207d9a80b11aceb20a915129456))
* **e2e:** wait for the agent's fresh chat before reopening in journey 94 ([25d5960](https://github.com/iblai/os/commit/25d596019156d39302abc8d0e177ce0d4054f29a))

### Build

* **deps:** bump next, @sentry/nextjs and the dompurify floor for new advisories ([71f22e6](https://github.com/iblai/os/commit/71f22e65402c82ec0587b8ccc2583c2b7301fe23))
* **deps:** clear the high pnpm audit advisories ([9ae825a](https://github.com/iblai/os/commit/9ae825ad149ee08eba9b4e201b52a414311959df))
* **deps:** drop write-excel-file, the SDK ships it ([03fed06](https://github.com/iblai/os/commit/03fed063af2c7cf9b7521ba065e47d4a692aafa3))

## [0.177.0](https://github.com/iblai/os/compare/v0.176.1...v0.177.0) (2026-10-22)

### Features

* **ext:** act by position on the picture, list on-screen elements first, picture at CSS size ([22ed461](https://github.com/iblai/os/commit/22ed461a8a6ab63907faf709a79bd64d2ae3b789))
* **ext:** double clicks to open what one click only selects, selected state in the list ([c2bf565](https://github.com/iblai/os/commit/c2bf565ff60b74d57d4095aa563371aba4d4af83))

### Bug Fixes

* **ext:** badges on the picture, real clicks after an instant scroll, real clicks in same-origin iframes ([e985a04](https://github.com/iblai/os/commit/e985a04270221bf186cd34970c9e103960262490))
* **ext:** cover check up the frame chain, offset after the retry, badges only on screen ([8911b6c](https://github.com/iblai/os/commit/8911b6c35309d7d9bdc428aa909af7319102928d))
* **ext:** page text keeps display: contents blocks and leaves a block's hidden content out ([c96816b](https://github.com/iblai/os/commit/c96816bd248d47ab55953fb27d6c7bd5d2be776b))
* **ext:** read the page text that is on screen, not what a modal covers ([36ce104](https://github.com/iblai/os/commit/36ce104cffaaf567049798bf3a556689beaa8db0))
* **tests:** type the dispatch spy and cast the injection via unknown so typecheck passes ([f600290](https://github.com/iblai/os/commit/f6002909ce8eb92b6ee3dd899e25515e682d77e6))

### Chores

* **ext:** bump Chrome extension to 1.1.8 ([b50a43b](https://github.com/iblai/os/commit/b50a43bc7a8ea093903808026ecfd49f103f0262))

## [0.176.1](https://github.com/iblai/os/compare/v0.176.0...v0.176.1) (2026-10-22)

### Chores

* bump @iblai/iblai-js to 2.48.0 ([32601a3](https://github.com/iblai/os/commit/32601a39bc452aad604d022f6cd54e78010aa63c))

## [0.176.0](https://github.com/iblai/os/compare/v0.175.0...v0.176.0) (2026-10-22)

### Features

* **llm:** move in-chat model change to the LLM tab, add User Models ([0c88319](https://github.com/iblai/os/commit/0c8831963ad24df6aa0553f6f3dfba40aada1a74)), closes [iblai/iblai-platform#2675](https://github.com/iblai/iblai-platform/issues/2675)

### Bug Fixes

* **settings:** title-case the Reopen Last Conversation label ([ee985d7](https://github.com/iblai/os/commit/ee985d79fcf774098bec800a7e1ff821f8be5c1b))

### Documentation

* add UI terminology and casing rules to AGENTS.md ([87ee1c7](https://github.com/iblai/os/commit/87ee1c77c4948338531658a18f6c25aa8bc8a86a))

### Tests

* **e2e:** add journey 92 for User Models ([e2d3639](https://github.com/iblai/os/commit/e2d36395b3178e11f0c3e719cd37b025e2a4a0cf)), closes [iblai/iblai-platform#2675](https://github.com/iblai/iblai-platform/issues/2675)
* **e2e:** drive the in-chat model change switch from the LLM tab ([75a7c37](https://github.com/iblai/os/commit/75a7c3762858750bd84bf9c0ec2163a76101bf01)), closes [iblai/iblai-platform#2675](https://github.com/iblai/iblai-platform/issues/2675)
* **e2e:** journey 92 reads the mocked switch, not the landing agent's ([c502c89](https://github.com/iblai/os/commit/c502c8976c0c9c3538788e496195c266db306c2b))
* **e2e:** let um-13 treat the open Edit Agent dialog as page-ready ([af93a09](https://github.com/iblai/os/commit/af93a098df9cdc8c6111a24ec00c9f1f82426366))
* **e2e:** scope journey 17's create-notification dialog to its test id ([0cc1f99](https://github.com/iblai/os/commit/0cc1f99a63da3ebf75d0b40b2770ccb9e9bfa7bc))
* **handlers:** type the dispatch-spy helper so typecheck passes ([2ad5b75](https://github.com/iblai/os/commit/2ad5b751eb8b5eab16e85c771cdc8ac2ad8674f1))

## [0.175.0](https://github.com/iblai/os/compare/v0.174.3...v0.175.0) (2026-10-21)

### Features

* **ext:** real clicks, a picture of the tab, focusable widgets, narration rows and a cap note ([47c19df](https://github.com/iblai/os/commit/47c19df806131e1df1466ce79b96bff691ea8660))

### Chores

* **ext:** bump Chrome extension to 1.1.7 ([5aefcf5](https://github.com/iblai/os/commit/5aefcf58e400e2ad83fc8237b0d456b0af6ed96f))

## [0.174.3](https://github.com/iblai/os/compare/v0.174.2...v0.174.3) (2026-10-21)

### Chores

* iblai-js bump 2.47.0 ([6b0e6f9](https://github.com/iblai/os/commit/6b0e6f9cd8dd542e19da4abb0558edfcc2cf50fe))

## [0.174.2](https://github.com/iblai/os/compare/v0.174.1...v0.174.2) (2026-10-21)

### Bug Fixes

* follow the in-chat model toggle to the LLM tab after the iblai-js 2.45.1 bump ([f457bfe](https://github.com/iblai/os/commit/f457bfe627eb340a177db429bff66e4ff40167c2))
* **llm-tab:** no false success toast when the paywall blocks the in-chat toggle ([b9c4f58](https://github.com/iblai/os/commit/b9c4f588a77e054323953cabf31ae8c4b20a3563))

### Chores

* iblai-js bump to 2.45.1 ([60132a9](https://github.com/iblai/os/commit/60132a980c0309676939476759ba8eacd5a6774b))
* iblai-js bump to 2.46.0 ([f70d2c7](https://github.com/iblai/os/commit/f70d2c7ac3fa809eb55680eb9041b502dc81325f))

### Tests

* expect the delayed blob URL revoke from web-containers 1.49 ([12c2fa6](https://github.com/iblai/os/commit/12c2fa6735674d2f1eed3dcab94b29872516c657))

## [0.174.1](https://github.com/iblai/os/compare/v0.174.0...v0.174.1) (2026-10-20)

### Bug Fixes

* **embed:** re-hydrate in place on MENTOR:AUTH_UPDATE instead of reloading ([810ce65](https://github.com/iblai/os/commit/810ce654a9d30a218aca5921131b8ff72fefb9b6))

## [0.174.0](https://github.com/iblai/os/compare/v0.173.0...v0.174.0) (2026-10-20)

### Features

* now logging than 7s TTS response latency + playwright testing patch ([02bcb3d](https://github.com/iblai/os/commit/02bcb3d6e4e443c90d1394b4d43ba3987ee8da1d))
* playwright tts coverage + explore page capitalization ([02292ca](https://github.com/iblai/os/commit/02292ca53071022f39ec3448db50951c5c3ca073))
* playwright tts test coverage update ([51dab1f](https://github.com/iblai/os/commit/51dab1f4573cda9b7141affe16de65e69368356e))

## [0.173.0](https://github.com/iblai/os/compare/v0.172.0...v0.173.0) (2026-10-19)

### Features

* **edit-mentor:** label the Reopen last conversation setting ([abec7b4](https://github.com/iblai/os/commit/abec7b4304ee1307d9ba12c44469fe1e8b56ec52))

### Chores

* **deps:** bump @iblai/iblai-js to 2.42.0 ([b4ac9b3](https://github.com/iblai/os/commit/b4ac9b377d4457227a1fabc8520e0d7db206d039))

### Tests

* **e2e:** cover reopening the last conversation (journey 90) ([1c371b5](https://github.com/iblai/os/commit/1c371b55c2ce161dee3621ee290908b811e33f36))
* **e2e:** read J6 model rows past the touch-only unavailable reason ([40fa358](https://github.com/iblai/os/commit/40fa3587a41775bd1ec41f038609f5e16440c9e4)), closes [#2146](https://github.com/iblai/os/issues/2146)

## [0.172.0](https://github.com/iblai/os/compare/v0.171.5...v0.172.0) (2026-10-19)

### Features

* **auth:** wire mentorai to per-tab authStorage (flag off) + bump iblai-js 2.7.3 ([fe7c60b](https://github.com/iblai/os/commit/fe7c60b4da8a366645113bb2725271ec1960ec5a))

### Bug Fixes

* **auth:** fill only empty stores on Tauri offline restore (no clobber) ([4629ac5](https://github.com/iblai/os/commit/4629ac529c8ebc7cb62d5407f9812b0e2d8976a6))
* **auth:** per-tab Tauri offline restore writes each store independently ([ac05304](https://github.com/iblai/os/commit/ac053048e8f6aae038111ea7f583419ef19d51b2))
* **auth:** route per-tab authStorage through an RSC-safe app-local module ([77b20cd](https://github.com/iblai/os/commit/77b20cd730e37cfdadafc3ffeb79d78c384a9af1))
* **per-tab-auth:** guard storage reads when getItem isn't a function ([e67ba4f](https://github.com/iblai/os/commit/e67ba4f0923f743dca2cc7ad5ba3c4f51399c3de))
* **per-tab-auth:** route main's new localStorage auth reads through the per-tab store ([be846cc](https://github.com/iblai/os/commit/be846cc5be8fb84039123b0456ae2b4fc7cd2681)), closes [#467](https://github.com/iblai/os/issues/467)

### Chores

* **auth:** expose NEXT_PUBLIC_IBL_PER_TAB_AUTH in runtime env.js ([a70931c](https://github.com/iblai/os/commit/a70931cc91093312fd0f50e86cb723569b0b6476))
* **deps:** bump @iblai/iblai-js to 2.13.1 ([0a5f399](https://github.com/iblai/os/commit/0a5f3991f2f61a0b5ea33d2939a27e4f0ef12860))
* **tauri:** release app-v0.95.28 ([18cea5b](https://github.com/iblai/os/commit/18cea5be30a0b6cb928872e51b80f61126bcdccb))

### Tests

* **auth:** fix web-utils mocks for per-tab authStorage imports ([79beade](https://github.com/iblai/os/commit/79beade8e7e2d42d59b43404cf060ce73282c0a4))

## [0.171.5](https://github.com/iblai/os/compare/v0.171.4...v0.171.5) (2026-10-16)

### Bug Fixes

* **code:** drop output-only ACP updates, emit on main, bump opencode to 1.19.0 ([ea2f045](https://github.com/iblai/os/commit/ea2f0450a705c54e68402a30f7f30b030af2e9e9))
* **code:** flush thoughts before reply and error, one bounded flush exit, test the wiring ([e629383](https://github.com/iblai/os/commit/e629383f74e122fe6b9b6648c8ddce640bf55146))
* **code:** forward admitted tool updates without the output the chat never reads ([5f56e36](https://github.com/iblai/os/commit/5f56e369d77c0785f064b1f5fac828bb11d47e04))
* **code:** one toast per failed Code turn, renumber code-48, round-3 review fixes ([79b5d7c](https://github.com/iblai/os/commit/79b5d7c9c92a46fb18c32a1fa838d89a0affb916))

### Chores

* **tauri:** release app-v0.95.27 ([c857256](https://github.com/iblai/os/commit/c8572567219a37cc070c64837619f2f36f9fe96a))

### Tests

* retry the two port re-binds that race the parallel cargo suite ([2136de9](https://github.com/iblai/os/commit/2136de9f9d71b144c4a7e789e61da61e6ae54ad0))

## [0.171.4](https://github.com/iblai/os/compare/v0.171.3...v0.171.4) (2026-10-16)

### Bug Fixes

* **ext:** vendor agent-ai with allow-downloads in the iframe sandbox ([04a6cfb](https://github.com/iblai/os/commit/04a6cfb2366be02842a41fefa8fc3434f02d37fa)), closes [iblai-web-frontend#2144](https://github.com/iblai/iblai-web-frontend/issues/2144)

### Chores

* **ext:** bump Chrome extension to 1.1.6 ([f861814](https://github.com/iblai/os/commit/f86181455251742423aac34c01015926ea6c7f63)), closes [#577](https://github.com/iblai/os/issues/577)

### Tests

* **e2e:** expect a finished turn's in_progress todo to render as to do ([ba87528](https://github.com/iblai/os/commit/ba8752871fd5ab93a7e093932ba6496ff16159e0))
* **e2e:** journey 86 covers chat download through the agent-ai launcher ([438f51a](https://github.com/iblai/os/commit/438f51abeffd84d53e222d8a080779cc2bc1d665))
* **e2e:** reopen the Edit Agent dialog when it closes during journey 45 setup ([5b04e4f](https://github.com/iblai/os/commit/5b04e4f16f970a3a86b68e589cc1c8b2aabd96a6))
* **e2e:** run journey 86 in CI with an e2e copy of the launcher ([9b521da](https://github.com/iblai/os/commit/9b521da13e7babe40d3b0ef109994cb96a3aa6d9))
* **e2e:** serve the agent-ai launcher from the embed harness ([b22642e](https://github.com/iblai/os/commit/b22642ee758276f1bf0b497d8442398f5b369048))
* **e2e:** wait for the settings saves in journey 13's Show Catalogue tests ([dff3eae](https://github.com/iblai/os/commit/dff3eaee1b0925c42631ed0c68211921adab44a3))

## [0.171.3](https://github.com/iblai/os/compare/v0.171.2...v0.171.3) (2026-10-15)

### Bug Fixes

* adopt iblai-js 2.40.6 + transpile react-gravatar (prod avatar crash) ([0e14c76](https://github.com/iblai/os/commit/0e14c768bcf99cb8c22788250ee30a072cc57f34))

## [0.171.2](https://github.com/iblai/os/compare/v0.171.1...v0.171.2) (2026-10-15)

### Performance

* adopt @iblai/iblai-js 2.40.1 (tree-shakeable web-containers) ([bbed213](https://github.com/iblai/os/commit/bbed2139670c21ee6237c8c1f26773832045fda3))
* trim first-load JS off error/404 and non-chat routes ([44f4d71](https://github.com/iblai/os/commit/44f4d717e90aa38a57dabbf88cd9903340a7adcf))

### Tests

* retire the web-utils iOS local-LLM gate guard (shipped in the SDK) ([71a39c3](https://github.com/iblai/os/commit/71a39c3c847628856e0386f36fbf7da0a5a1659a))

## [0.171.1](https://github.com/iblai/os/compare/v0.171.0-patch.2...v0.171.1) (2026-10-15)

### Chores

* iblai js bump 2.40.4 > patch version update ([eeae31e](https://github.com/iblai/os/commit/eeae31e82c6b9bbc038c33531893859a672f40fc))

## [0.171.0](https://github.com/iblai/os/compare/v0.170.0...v0.171.0) (2026-10-15)

### Features

- **code-mode:** describe every Code-turn step, card, line and error in plain words ([20541fe](https://github.com/iblai/os/commit/20541fe7ee4b276fc92db7d1f5e2867a8c2bec98))

### Bug Fixes

- **code-mode:** keep task-list items plain, test the permission payload, fix the ledger notes ([616116a](https://github.com/iblai/os/commit/616116ab09cdec38c2f43b96e1a2483b68d88c37))
- **e2e:** read an unfinished task of a finished turn as To do ([c3dbc91](https://github.com/iblai/os/commit/c3dbc91202a952f0b2194ff3b6e5861fb6e58502))

### Chores

- **code-mode:** move the plain-words Code-turn UI to the SDK and pin @iblai/iblai-js 2.38.0 ([a441380](https://github.com/iblai/os/commit/a4413800b5b7221d5dac62a131c3268be218723c))
- **tauri:** release app-v0.95.26 ([1e6fd4b](https://github.com/iblai/os/commit/1e6fd4b5bdfa573ff487a899790288da13806e04))

## [0.170.0](https://github.com/iblai/os/compare/v0.169.3...v0.170.0) (2026-10-15)

### Features

- **ui:** let PopoverContent portal into a given container ([90f76a8](https://github.com/iblai/os/commit/90f76a834ec9ebd08fe7dd980050077db88a4a4c))

### Bug Fixes

- **create-agent:** portal the category list into the dialog so the wheel scrolls it ([4d1e221](https://github.com/iblai/os/commit/4d1e221436a14a42e36230b97b3f5e168fdbe699))

### Chores

- **deps:** bump @iblai/iblai-js to 2.39.1 for the camera dialog fix ([45fc836](https://github.com/iblai/os/commit/45fc836e23d0d301b3b61f8bf9b553438fda2b07))

### Documentation

- **e2e:** add journeys 87 and 88 to coverage ([00a8aa0](https://github.com/iblai/os/commit/00a8aa0f18458fa21e6e9b15c28b1c50c911339c))

### Styles

- prettier-format CHANGELOG bullets ([1084e1d](https://github.com/iblai/os/commit/1084e1d3420c41dc7b3121097f6f65de2139cb6f))

### Tests

- **create-agent:** cover wheel scrolling the category list inside the dialog ([49ec699](https://github.com/iblai/os/commit/49ec699fe94969ae8237b12be54cf4528b884aed))
- **e2e:** journey 87 — closing the camera dialog keeps the page clickable ([4733088](https://github.com/iblai/os/commit/4733088d227b1aaf19539c50aefdebd7be39814d))
- **e2e:** journey 88 — Create Agent category list scrolls with the wheel ([e939893](https://github.com/iblai/os/commit/e9398938833b901be991eb2a7b7c8cfc273f4c37))

## [0.169.3](https://github.com/iblai/os/compare/v0.169.2...v0.169.3) (2026-10-14)

### Bug Fixes

- **embed:** re-check auth via a token-update event instead of reloading ([3d3c46c](https://github.com/iblai/os/commit/3d3c46cc3d516626ce4579669c807ae313749484)), closes [os#580](https://github.com/iblai/os/issues/580)

## [0.169.2](https://github.com/iblai/os/compare/v0.169.1...v0.169.2) (2026-10-13)

### Bug Fixes

- **embed:** re-hydrate in place on authExpired tokens instead of reloading ([53c5c5a](https://github.com/iblai/os/commit/53c5c5a11d6ffa1c77e506536b2de27ed75d7175))

## [0.169.1](https://github.com/iblai/os/compare/v0.169.0...v0.169.1) (2026-10-13)

### Bug Fixes

- **auth:** single-flight 401 recovery so a burst recovers once ([a0a7ecd](https://github.com/iblai/os/commit/a0a7ecd5ccb5957503c0f55fe3a61c9c47bf4d1f)), closes [iblai-web-frontend#2140](https://github.com/iblai/iblai-web-frontend/issues/2140)
- **embed:** recover 401s without a full page reload ([81287f4](https://github.com/iblai/os/commit/81287f47cc785a2c664b9e7635bf3c5dbf8698ec))

## [0.169.0](https://github.com/iblai/os/compare/v0.168.1...v0.169.0) (2026-10-13)

### Features

- **mentor:** use the SDK draggable accessibility button ([7701ac3](https://github.com/iblai/os/commit/7701ac367c647a53bb6040e5b52952e0bf8a9c50)), closes [iblai/iblai-platform#2611](https://github.com/iblai/iblai-platform/issues/2611)

### Bug Fixes

- **deps:** override handlebars to 4.7.10 for the audit gate ([7f4bf53](https://github.com/iblai/os/commit/7f4bf53a50c3205f4112740e9ab035211ebf0ca5))
- **deps:** override vulnerable transitive packages for the audit gate ([07deefc](https://github.com/iblai/os/commit/07deefc0b69af790c969052df3daf2014af71a11))
- **mentor:** key the sidebar's pinned list cache by org and user only ([93968bf](https://github.com/iblai/os/commit/93968bff65b57ff02d7da79d064e7e077a631275)), closes [iblai/iblai-platform#2611](https://github.com/iblai/iblai-platform/issues/2611)

### Chores

- **deps:** bump @iblai/iblai-js to 2.31.0 ([40f2fa5](https://github.com/iblai/os/commit/40f2fa5c827914c0b4bda6e089c8946ade4b74d9)), closes [#2611](https://github.com/iblai/os/issues/2611)

### Tests

- **e2e:** add journey 83 for the draggable accessibility button ([c7009a8](https://github.com/iblai/os/commit/c7009a8ac33b26a04839733abe62ca7eb02f68aa)), closes [iblai/iblai-platform#2611](https://github.com/iblai/iblai-platform/issues/2611)
- **tts:** expect the trailing slash on the chat-message TTS endpoint ([a303818](https://github.com/iblai/os/commit/a303818e7f5d42def908f6599198012487cc48ad))

## [0.168.1](https://github.com/iblai/os/compare/v0.168.0...v0.168.1) (2026-10-13)

### Chores

- **ext:** bump Chrome extension to 1.1.5 ([1ba663c](https://github.com/iblai/os/commit/1ba663c16b10b37709fd42d01935647cb882fd0d)), closes [#574](https://github.com/iblai/os/issues/574)

## [0.168.0](https://github.com/iblai/os/compare/v0.167.1...v0.168.0) (2026-10-13)

### Features

- **embed:** add a full screen button to the embed nav bar ([ce86fd4](https://github.com/iblai/os/commit/ce86fd4d8f6a112ef99453c0ffc20d084299aae2))
- **embed:** add allow-fullscreen URL flag ([eb01159](https://github.com/iblai/os/commit/eb0115953826288c0cfaa0991ada89de964af14f))
- **embed:** add the allow full screen toggle to the embed tab ([2e34b0c](https://github.com/iblai/os/commit/2e34b0c8411052f72bfd9c3905457d9fc49a67ff))

### Tests

- **e2e:** cover the embed allow full screen flow ([dc34afb](https://github.com/iblai/os/commit/dc34afb46f79e15ee21279bbb14a6bbbe6412b79))
- **e2e:** give cp-chat-04 a 60s wait for guided prompts ([c51cf90](https://github.com/iblai/os/commit/c51cf901c413502ff89ec5528e94c18c37cd8c5e))
- **e2e:** wait for the settings save before generating embed code ([10bb9a8](https://github.com/iblai/os/commit/10bb9a852569371f29072c9d550c7fb20e57762c))
- **embed:** give the [#2592](https://github.com/iblai/os/issues/2592) hydration setup a 30s hook timeout ([1f09064](https://github.com/iblai/os/commit/1f09064575313da0d70db938d29ad435e6a992db))
- **embed:** run the snippet tests on fake timers ([04f46b0](https://github.com/iblai/os/commit/04f46b0d31d7735da152c097b5fa3523576d76d8))

## [0.167.1](https://github.com/iblai/os/compare/v0.167.0...v0.167.1) (2026-10-12)

### Bug Fixes

- **extension:** don't try to read the Chrome Web Store ([97959ee](https://github.com/iblai/os/commit/97959ee841693206b8fa526032883abd7b62b7a2))

## [0.167.0](https://github.com/iblai/os/compare/v0.166.0...v0.167.0) (2026-10-12)

### Features

- **chat:** add SdkChat, the OS wrapper around the SDK Chat ([f220fba](https://github.com/iblai/os/commit/f220fbafc81586e67e47162c3e6e85fb7e8dec12))
- **chat:** pass the composer labels to the SDK chat ([b60b858](https://github.com/iblai/os/commit/b60b8586be47776435340b31ef34143fbadf446d))
- **chat:** render the SDK chat on the agent page ([69b8ef5](https://github.com/iblai/os/commit/69b8ef5b6c988173950b4b06e239a3c6b4bf5bed))
- **embed:** move incognito, help and support into the ? menu ([f51f097](https://github.com/iblai/os/commit/f51f097dff624341bd5256466824a6c5d8bdd73e))
- **embed:** redesigned embed header with a New chat button; no close button in LTI launches ([48ee7a4](https://github.com/iblai/os/commit/48ee7a4151f5dcc7f872a49d7bf6b59003603914))
- **projects:** render the SDK chat on the project chat page ([d1ab5a6](https://github.com/iblai/os/commit/d1ab5a66f4aec0a9ab3045e2d4b75f2226ba9359))
- **settings:** add the Welcome Screen tab and in-chat model change labels ([85dc472](https://github.com/iblai/os/commit/85dc4728b43eea22072f8cf0e482ee3d582d72ae))

### Bug Fixes

- **app:** show a high-resolution ibl.ai logo when the tenant logo fails to load ([bfd2a09](https://github.com/iblai/os/commit/bfd2a090a72d8ac2ca47c3d835af9b69f8896822))
- **chat:** keep the accessibility button above the phone composer ([2bd65e4](https://github.com/iblai/os/commit/2bd65e431e21bf25f78c1b2e25606ef8f2ca8b46))
- **chat:** key the cached session by tenant and agent ([#2536](https://github.com/iblai/os/issues/2536)) ([caa6d95](https://github.com/iblai/os/commit/caa6d956deeb6dd119869d43e013112f8f067871))
- **deps:** lift handlebars to 4.7.10 for two critical advisories ([68d4efa](https://github.com/iblai/os/commit/68d4efaa887db34d399e252b4281bac5dbef9a10))
- **settings:** drop the privateMode label the SDK removed ([2f776c9](https://github.com/iblai/os/commit/2f776c948198426b5869b0215351bc90d549b715))
- **tour:** start the product tour on the sdk chat composer ([67edcfd](https://github.com/iblai/os/commit/67edcfde274a791553148bb55e67ec2456ab9e13)), closes [#2536](https://github.com/iblai/os/issues/2536)

### Refactors

- **chat:** read Code permission sessions from the SDK ([674d1db](https://github.com/iblai/os/commit/674d1dbb4f6a84a4adb82b75b801d4d4ed39032b))

### Chores

- **deps:** bump @iblai/iblai-js to 2.36.0 ([4227fbf](https://github.com/iblai/os/commit/4227fbf501a51ea6aed70d0c54c5c5f75985e35e))
- **deps:** bump @iblai/iblai-js to 2.36.2 ([148c663](https://github.com/iblai/os/commit/148c66354a88dd4d0f4162f1bc75de8c36155757))

### Documentation

- **e2e:** record the [#2586](https://github.com/iblai/os/issues/2586) checkpoints in coverage ([11cb855](https://github.com/iblai/os/commit/11cb855ffc36fd30e10326270c2eb7e83f1d7a7a))
- **e2e:** record the redesign journeys 79-84 in coverage ([55911ca](https://github.com/iblai/os/commit/55911caa9a8282f92d0af6af9cd2afd8f97e280b))

### Styles

- apply prettier to CHANGELOG ([b68fdca](https://github.com/iblai/os/commit/b68fdca3904c9dfb893ab2b1f7ed3f84c8d4f9b2))
- **app:** thin scrollbars app-wide ([99fc0a7](https://github.com/iblai/os/commit/99fc0a7c51fa9c4b29db52e357a7c493e14027a9))

### Tests

- **app-sidebar:** expect the tenant and agent session cache key ([70ac4e0](https://github.com/iblai/os/commit/70ac4e0c2d6bc19c6738b7e23d71d61e2fdec04c))
- **e2e:** add the [#2586](https://github.com/iblai/os/issues/2586) redesign journeys 79-84 ([5a91ee9](https://github.com/iblai/os/commit/5a91ee9eae67db17ef5b501f113477fc3d9954cd))
- **e2e:** assert one session per new chat (nav-08, nav-09) ([3e0fd28](https://github.com/iblai/os/commit/3e0fd285e28bef39953628838932f7cf2b694580))
- **e2e:** cover stale session id self-heal (journey 85) ([571e174](https://github.com/iblai/os/commit/571e174f1f8fb827cefda7546c2375432ca30494))
- **e2e:** cover the Explore agents hint and two-column layout (sem-07) ([b201fd2](https://github.com/iblai/os/commit/b201fd26fedb2360827e36389027d61cdab3f600))
- **e2e:** cover the SDK chat composer, uploads, tools, stop and WS drop ([524754a](https://github.com/iblai/os/commit/524754a0b1394a2f7f63befdc811dc8045f3385d))
- **e2e:** follow the [#2586](https://github.com/iblai/os/issues/2586) composer and embed redesign in existing journeys ([828c0d6](https://github.com/iblai/os/commit/828c0d63a7772c35264b42eb2b81d37908e80000))
- **e2e:** follow the new embed header, welcome screen and model picker ([91c78b7](https://github.com/iblai/os/commit/91c78b72315c3a5451cbf61abf2eac4dbb3eace3))
- **e2e:** require the agent model's display name for students (icm-10) ([d72ce34](https://github.com/iblai/os/commit/d72ce34686e79b7b979700676bc94b68d5197755))
- **e2e:** serve a second-origin embed harness for embed specs ([01dc214](https://github.com/iblai/os/commit/01dc21429a4fdfa7eec4b9ee6ece35ff8853538c))
- **tts:** expect the trailing slash on the chat-message tts endpoint ([a32a9cc](https://github.com/iblai/os/commit/a32a9cc0a5999f9750ff1cbb36f89e7386671617))

## [0.166.0](https://github.com/iblai/os/compare/v0.165.3...v0.166.0) (2026-10-12)

### Features

- **desktop:** report Rust-side errors to Sentry ([1ae7766](https://github.com/iblai/os/commit/1ae77661bbba56da398d2d899d8dc26d6247567b))

### Bug Fixes

- close two gaps found reviewing the Sentry change ([f64c201](https://github.com/iblai/os/commit/f64c201908adba8b7ecc3dce4fb2a506099c799e))
- **desktop:** never let telemetry setup crash the app ([0bb12e8](https://github.com/iblai/os/commit/0bb12e88b6d0429a154d94c879a6523094c91578))
- **test:** expect the trailing slash the TTS endpoint is called with ([68e01b3](https://github.com/iblai/os/commit/68e01b318035aeef3c3f0ba5f51da8541b29fcbe))

### Chores

- **tauri:** release app-v0.95.25 ([74f4d74](https://github.com/iblai/os/commit/74f4d744591df08c27066c586de508c0eb3be05b))

## [0.165.3](https://github.com/iblai/os/compare/v0.165.2...v0.165.3) (2026-10-11)

### Bug Fixes

- **ext:** vendor current agent-ai UMD so mentor selection reaches the URL ([756d41f](https://github.com/iblai/os/commit/756d41fd2d4c4b8ddf1876b20ee3a32ef2a65d90))

## [0.165.2](https://github.com/iblai/os/compare/v0.165.1...v0.165.2) (2026-10-10)

### Chores

- **ext:** bump Chrome extension to 1.1.3 ([73da04f](https://github.com/iblai/os/commit/73da04f856ce35d6bfed6ad058faf4987bf83b61))

## [0.165.1](https://github.com/iblai/os/compare/v0.165.0...v0.165.1) (2026-10-10)

### Bug Fixes

- **tts:** add trailing slash to the chat-message TTS endpoint ([599e2e5](https://github.com/iblai/os/commit/599e2e56dc34fbeef7b7d4017dd791fba0a51682))

## [0.165.0](https://github.com/iblai/os/compare/v0.164.1...v0.165.0) (2026-10-09)

### Features

- **ext:** keep a downloadable build artifact + enable mentor selection ([b332ebd](https://github.com/iblai/os/commit/b332ebd5297b865aefc96f911a1e5b75a729d131))

## [0.164.1](https://github.com/iblai/os/compare/v0.164.0...v0.164.1) (2026-10-09)

### Chores

- **build:** rebuild image with updated NEXT_IMAGE_PATTERNS ([28c1d98](https://github.com/iblai/os/commit/28c1d98076285bac997a6b6308c5c561746817ac))

## [0.164.0](https://github.com/iblai/os/compare/v0.163.1...v0.164.0) (2026-10-09)

### Features

- **embed:** add Allow Agent Selection toggle to the Embed tab ([1837439](https://github.com/iblai/os/commit/183743993b99dcd22d03a3790928c517ad843e5e))
- **embed:** add allow-mentor-selection URL flag and keep it through navigation ([8796234](https://github.com/iblai/os/commit/87962347ad7a8b41eb3165bb7e0f03504495324f))
- **embed:** show a single Agents button in the embed sidebar when allowed ([22a93c0](https://github.com/iblai/os/commit/22a93c0485a99a614d7c20897155b3478b8321e1))
- **explore:** hide agent creation on Explore when agent selection is on ([c8a2513](https://github.com/iblai/os/commit/c8a2513ac21d4846f1747f466c41d041595c0d69))
- **explore:** slim Explore for agent selection in the embed ([5ae6c86](https://github.com/iblai/os/commit/5ae6c8689d58cba56f52c3eed7a86b9bf6788dfc))

### Bug Fixes

- **embed:** title-case Explore Agents and match the agent name style in the top bar ([2341262](https://github.com/iblai/os/commit/234126290d19e4455d4819108fb6e8d41e829880))

### Reverts

- **explore:** keep the Explore page and embed top bar unchanged ([1c46eaa](https://github.com/iblai/os/commit/1c46eaa8750df27fffa1ff2eea51e29e26818996))

### Styles

- prettier formatting of CHANGELOG ([bbe3742](https://github.com/iblai/os/commit/bbe374279d3d779e786130649789bac4856b08e1))

### Tests

- **embed:** cover allow-mentor-selection flag, toggle, sidebar and Explore ([c5ec7d0](https://github.com/iblai/os/commit/c5ec7d066de4e6a90270abb2e01abb9bc3ed954e))

## [0.163.1](https://github.com/iblai/os/compare/v0.163.0...v0.163.1) (2026-10-08)

### Chores

- **deps:** bump @iblai/iblai-js 2.29.0 -> 2.33.1 ([3f386d2](https://github.com/iblai/os/commit/3f386d2edd7dd516f813e963ba68c806a5aab502))

## [0.163.0](https://github.com/iblai/os/compare/v0.162.3...v0.163.0) (2026-10-08)

### Features

- **os:** adding incognito and fixes for history ([61252b9](https://github.com/iblai/os/commit/61252b9a9765c4345cb3453ead290ee10a9d956b))

### Bug Fixes

- **os:** adding fix for the new chat button lookup ([9292dbc](https://github.com/iblai/os/commit/9292dbcebe274915367cc3863bfffda10d165324))
- **os:** adding fix for the playwright test ([641ffa7](https://github.com/iblai/os/commit/641ffa77904e6c39c1d5f4401e3a94f6ab9febc8))
- **os:** adding fix for the system audit ([f2e15ff](https://github.com/iblai/os/commit/f2e15ffa6579c1730aea051e193a59bd73288f9f))

## [0.162.3](https://github.com/iblai/os/compare/v0.162.2...v0.162.3) (2026-10-08)

### Bug Fixes

- **desktop:** also treat microsoft-graph SSO as an in-app OAuth URL ([33a2725](https://github.com/iblai/os/commit/33a272529bf7c14ddd8e4c7d340a24ec4a11bb4a))
- **desktop:** open Microsoft/Azure AD sign-in in the in-app OAuth popup ([79a6bca](https://github.com/iblai/os/commit/79a6bcadb1ee2fff7bbafb069461298eae157a19))

### Chores

- **tauri:** release app-v0.95.24 ([f6c53e0](https://github.com/iblai/os/commit/f6c53e0b8d019fe0719293bad9dfb782a54edc92))

## [0.162.2](https://github.com/iblai/os/compare/v0.162.1...v0.162.2) (2026-10-07)

### Tests

- **e2e:** pin gpt-5 for journey 52's reasoning + tool-call test ([eaf3d59](https://github.com/iblai/os/commit/eaf3d59b279cf40034df4504be6dd17515b21976))

## [0.162.1](https://github.com/iblai/os/compare/v0.162.0...v0.162.1) (2026-10-06)

### Chores

- **deps:** bump @iblai/iblai-js to 2.29.2 ([b98cbef](https://github.com/iblai/os/commit/b98cbefb485a1272907ee689067a44409400d369)), closes [iblai/iblai-web-frontend#2123](https://github.com/iblai/iblai-web-frontend/issues/2123)

### Documentation

- **e2e:** add mgmt-23 per-model LLM availability checkpoint ([30ea2b7](https://github.com/iblai/os/commit/30ea2b719371d58cf631272e62624781464fa8df))

### Styles

- format CHANGELOG bullets ([30bf4e6](https://github.com/iblai/os/commit/30bf4e6bb081e224eddf84b5b00d622289ca01e4))

### Tests

- **e2e:** add model-row helpers to the LLM tab page object ([c5f86c1](https://github.com/iblai/os/commit/c5f86c1bb20373675cfd534e1d4b74152e037a2e))
- **e2e:** cover per-model LLM availability in the agent LLM picker ([9a68c08](https://github.com/iblai/os/commit/9a68c080fa30760837a8b868719a7ba39516d6ae))

## [0.162.0](https://github.com/iblai/os/compare/v0.161.0...v0.162.0) (2026-10-05)

### Features

- **code:** list Codex's models from codex debug models, not a probe session ([679ae56](https://github.com/iblai/os/commit/679ae5659a82b51573a2664533bb6ef027b9e90c))
- **code:** plain-words app name, two reminders, no local checks, IBL_VIBE_SKILLS_TAG, data-dir lock ([80878cb](https://github.com/iblai/os/commit/80878cbfcf4ba240f8fb946ebf0247786b6e6a51))
- **domains:** allow DNS-over-HTTPS lookups and surface custom domains in code mode ([7aab6d2](https://github.com/iblai/os/commit/7aab6d281da13bee74eea0210ed25c9db4c068a6))
- run Code mode on Codex and Claude Code over ACP with the SDK LLM Selection model picker ([a653dca](https://github.com/iblai/os/commit/a653dca57492415756ad1c3b1cfc019fd2942ba9))

### Bug Fixes

- **code-mode:** mention the Domains panel only to platform admins ([6888f03](https://github.com/iblai/os/commit/6888f03841efb667ddcdd5243c92c22cbf6039e1))
- **code-mode:** point the Domains hint at the sidebar's Advanced entry ([0e33def](https://github.com/iblai/os/commit/0e33def1adf972ec9b487c46619b85e7a1967017))
- **code:** drop the in-app sign-in, name the ChatGPT app; loud unknown state, spawn deadline, tests ([2cdb76e](https://github.com/iblai/os/commit/2cdb76ea224650bf4e961cd76a5475f086daf974))
- **code:** plain-words replies and an app named after what it is, never the template ([616a745](https://github.com/iblai/os/commit/616a745088936e4b560c35e53de1ada97b100e3b))
- **code:** self-review fixes for Codex modes, agent config, macOS 13.5, picker; audit overrides ([95ea185](https://github.com/iblai/os/commit/95ea1854800500566658a9a40933f0e0c98c93ea))
- **code:** strip npm_config env from the managed npm; IBL_MASK_ACCOUNT_EMAIL for screenshots ([b7f3137](https://github.com/iblai/os/commit/b7f3137cac488a51b32a258072186f679d49f1d2))
- **code:** strip npm_config env from the managed npm; IBL_MASK_ACCOUNT_EMAIL for screenshots ([0054aeb](https://github.com/iblai/os/commit/0054aeb79180737513fe1a21ed8fdf9a2460c66e))
- **deps:** ignore the unpatched braces advisory GHSA-vfj7-8cjw-p6xm in pnpm audit ([dfeba33](https://github.com/iblai/os/commit/dfeba338ea676e2c8f2b1c4cd2a130f9511c604d))

### Chores

- **tauri:** release app-v0.95.23 ([f9154f4](https://github.com/iblai/os/commit/f9154f4ba717c051e0bc942c8fcf1cdee90db02b))

### Tests

- **e2e:** drop in-stream bounce-dot check from journey 52 tool-call test ([1e21354](https://github.com/iblai/os/commit/1e2135460f8057d3f8e71f9d6811d7f6d4821ebd))

## [0.161.0](https://github.com/iblai/os/compare/v0.160.0...v0.161.0) (2026-10-05)

### Features

- os product tour implementation ([d48b82b](https://github.com/iblai/os/commit/d48b82bebeb44b4c6b6307f53eace756ad8ef076))

## [0.160.0](https://github.com/iblai/os/compare/v0.159.2...v0.160.0) (2026-10-02)

### Features

- **mentor:** adding virtual machine sheell and hsitory fixes ([fe130e9](https://github.com/iblai/os/commit/fe130e9e86a4659c201d73671c7943946747c135))

### Bug Fixes

- **deps:** bump axios to 1.20.0 for the seven high advisories ([0487215](https://github.com/iblai/os/commit/048721546940ffec36ef8ed1a80861a2889b0a29))
- **e2e-tests:** fix for the e2e tests ([8182f47](https://github.com/iblai/os/commit/8182f4794b460f763abb8c8b72f8745dbb24f6fc))
- **e2e:** delete a freshly created network policy in journey 79 and make it parallel-safe ([a7a84d2](https://github.com/iblai/os/commit/a7a84d27b66b4c767b64f5d96b9be27f8fbdfdd0))
- **e2e:** match the published SDK copy in the Virtual Machine journey and scope every lookup to its dialog ([931daaf](https://github.com/iblai/os/commit/931daaf1c2775a721db5ab6a95d4470cc3d7a7ab))
- **mentor:** adding fix for the audit and agent provider ([2768d06](https://github.com/iblai/os/commit/2768d06f8d178e577527150fe24f1e195fa0a0bb))
- **mentor:** adding fix for the pnpm audit ([612f6d9](https://github.com/iblai/os/commit/612f6d9ea3f7572b95016d9755859c11ce72674b))
- **mentor:** e2e test fixes for virtual machine, history fixes for canvas and tools ([a769c50](https://github.com/iblai/os/commit/a769c5003b39537454370e9ea5fc1bd345b7ab8d))
- **mentor:** fix for the system audit ([7a7b87f](https://github.com/iblai/os/commit/7a7b87f446d84900973a5dc8b66cbc6067312531))
- **os:** fix for the unit test config file ([94460a9](https://github.com/iblai/os/commit/94460a9ae7f52fdebd5a51999b138a61d9944962))

## [0.159.2](https://github.com/iblai/os/compare/v0.159.1...v0.159.2) (2026-10-01)

### Documentation

- add "comment only when necessary" rule to CLAUDE.md/AGENTS.md ([49bfd43](https://github.com/iblai/os/commit/49bfd43c99c62a6abf8a30f9a2af16144185ab5e))

## [0.159.1](https://github.com/iblai/os/compare/v0.159.0...v0.159.1) (2026-09-30)

### Bug Fixes

- **deps:** bump axios to 1.20.0 and lift the brace-expansion floor to 5.0.11 ([29d21e3](https://github.com/iblai/os/commit/29d21e342143d0f754c53078ff79bb43dfc851d0))
- **deps:** lift the undici override past three new high advisories ([aa9b62d](https://github.com/iblai/os/commit/aa9b62d05c124a07ad1d13c4c1b849af1d0e01e0))

### Refactors

- **edit-mentor-modal:** render the SDK AgentApiTab from the API tab ([49b570b](https://github.com/iblai/os/commit/49b570ba2f5f8f924917bd138e0a2f4358497567))
- **edit-mentor-modal:** render the SDK AgentToolsTab from the Tools tab ([ffa64cc](https://github.com/iblai/os/commit/ffa64cc61623c89075b9682790136abc716fa7ed))
- **workflows:** toggle agent tools with the SDK useToggleTools hook ([94b0736](https://github.com/iblai/os/commit/94b07362eb04fe5a0e4aed583c91aeddc0c4c2f6))

### Chores

- **deps:** bump @iblai/iblai-js to 2.26.0 ([681251d](https://github.com/iblai/os/commit/681251deb24d8ef955e83a608265b792491aa712)), closes [#2111](https://github.com/iblai/os/issues/2111)
- **i18n:** drop the API tab messages now owned by the SDK ([90295e4](https://github.com/iblai/os/commit/90295e4480fe04e7c20d5ec6a7e84dbc2e4bab51))
- **i18n:** drop the tabsToolsTab messages now owned by the SDK ([14c2f89](https://github.com/iblai/os/commit/14c2f893491f24da19c51cbf93dd2dc755976a60))

### Styles

- prettier-format CHANGELOG.md ([34881a9](https://github.com/iblai/os/commit/34881a9e14539156282fb66b10330e715b333b54))

### Tests

- **e2e:** add agent API tab journey with an ApiTab page object and key residue reaper ([648b986](https://github.com/iblai/os/commit/648b98695560cd3412dc6cd04752f049b0deb0e5))
- **e2e:** add agent Tools tab journey and harden the ToolsTab page object ([7ab7760](https://github.com/iblai/os/commit/7ab7760a0d1e92a37010c081b768ce435928427b))
- **e2e:** read API tab row names in one snapshot ([6e33cc5](https://github.com/iblai/os/commit/6e33cc562b2cd1e3fd87eb7932ccf87283e206ad))
- **e2e:** record API tab coverage for journey 78 ([d3813b8](https://github.com/iblai/os/commit/d3813b8b39493e92f33698e837d67dd6046fea7f))
- **e2e:** record Tools tab coverage for journey 77 ([61d7bd1](https://github.com/iblai/os/commit/61d7bd13aef3a4a8f0e07142d6c40ed59dcff323))

## [0.159.0](https://github.com/iblai/os/compare/v0.158.6...v0.159.0) (2026-09-30)

### Features

- **datasets:** render the SDK datasets tab with plain props only ([913f26c](https://github.com/iblai/os/commit/913f26c4efe59f0bf3e62f17b20e5fc178de52bc))

### Bug Fixes

- **chat:** clear the upload notification timer on unmount ([5dedda8](https://github.com/iblai/os/commit/5dedda87b64e28eb0d364d9ddf6b383e76e0be50))
- **e2e:** resolve dataset gating without app source in CI ([e984d9f](https://github.com/iblai/os/commit/e984d9f3af417520edfe6e6373a039efae153200))

### Reverts

- **chat:** drop the OS chat-input-form timer fix ([f7fc5bb](https://github.com/iblai/os/commit/f7fc5bba0393e437dbf47e894e40fbbcd29c1eea)), closes [iblai-platform#2586](https://github.com/iblai/iblai-platform/issues/2586)
- **icons:** keep OpenFolderIcon in svg-icons ([14d0b65](https://github.com/iblai/os/commit/14d0b65286e1b417b25bad84eba5266d5d1a9fe3)), closes [iblai-platform#2586](https://github.com/iblai/iblai-platform/issues/2586)

### Chores

- remove unused dataset and project components ([887aea9](https://github.com/iblai/os/commit/887aea9811aaaad348c853d938cfb21b0759e817))

### Documentation

- **e2e:** update dataset coverage map ([04e76ac](https://github.com/iblai/os/commit/04e76aca8894c786b3aaaa18b58ea91c1dcd0429))

### Styles

- format CHANGELOG with prettier ([ed83741](https://github.com/iblai/os/commit/ed83741efec0b1b25f757535abe78c8b88be1aa3))

### Tests

- **e2e:** cover every dataset resource type and row action ([07e2377](https://github.com/iblai/os/commit/07e23770078014a23b988df3145aeaeebb1c7d97))

### Build

- **deps:** bump @iblai/iblai-js to 2.24.0 ([cebc8c7](https://github.com/iblai/os/commit/cebc8c7e577b3c065f725467b4c3ad350c774a37)), closes [iblai-web-frontend#2108](https://github.com/iblai/iblai-web-frontend/issues/2108)

## [0.158.6](https://github.com/iblai/os/compare/v0.158.5...v0.158.6) (2026-09-30)

### Chores

- **ext:** bump Chrome extension to 1.1.2 to publish the tenant-switch fixes ([202c5b9](https://github.com/iblai/os/commit/202c5b91f85dee83b59904603312bdf1536c8099)), closes [#546](https://github.com/iblai/os/issues/546)

## [0.158.5](https://github.com/iblai/os/compare/v0.158.4...v0.158.5) (2026-09-30)

### Bug Fixes

- **ext:** refresh agent-ai cached host auth on tenant switch (stop revert) ([98ba6ae](https://github.com/iblai/os/commit/98ba6aeea238c9a1a85eaf54da3e90aa64063945))
- **ext:** snapshot tenant-switch redirect path before the async auth ([12728c8](https://github.com/iblai/os/commit/12728c8c9b67da43711faf909e220fb6a8ad9044))

## [0.158.4](https://github.com/iblai/os/compare/v0.158.3...v0.158.4) (2026-09-29)

### Bug Fixes

- **mentor:** persist embed Context Aware and Open By Default toggles ([03b545a](https://github.com/iblai/os/commit/03b545a83f538bbb37a8a8af8d3b8c9fc8e29923))
- **mentor:** stop Create Embed overwriting Advanced CSS ([05c982f](https://github.com/iblai/os/commit/05c982fa0041562848bb2cb04be422d155dfa3cd))

### Chores

- **deps:** bump @iblai/iblai-js to 2.23.1 ([fb474c6](https://github.com/iblai/os/commit/fb474c63afd369bc11844f4614f31b97fe1a1b11))
- **deps:** bump @iblai/iblai-js to 2.26.0 ([f2e802b](https://github.com/iblai/os/commit/f2e802b7abd0b0ce0338c40063a9489434de230e))

### Documentation

- **e2e:** add mob-08 to coverage ([e04447f](https://github.com/iblai/os/commit/e04447fe98aa73a562dd90dceb806429e6b8653e))

### Styles

- prettier-format CHANGELOG bullets ([3578f5c](https://github.com/iblai/os/commit/3578f5cb6c3b33624a18dcf287593a8add49f4d1))

### Tests

- **e2e:** mobile profile dropdown shows Admin/User labels ([9d28389](https://github.com/iblai/os/commit/9d283894278b79f2b06e9eb66574ca836de0f552))
- **mentor:** regression tests for Advanced CSS ownership ([7aebf3d](https://github.com/iblai/os/commit/7aebf3dd18f7f39e56ed11f73bb95dd26cc253fe))
- **mentor:** regression tests for embed toggle persistence ([2ca81e8](https://github.com/iblai/os/commit/2ca81e87458858032ceec135913677ffc041b2f7))

## [0.158.3](https://github.com/iblai/os/compare/v0.158.2...v0.158.3) (2026-09-29)

### Bug Fixes

- **embed:** don't run cross-SPA storage sync in an iframe (reverted switches) ([caae732](https://github.com/iblai/os/commit/caae7326359efc58217a5f52e84c8e1114980b04))

## [0.158.2](https://github.com/iblai/os/compare/v0.158.1...v0.158.2) (2026-09-29)

### Bug Fixes

- **ext:** switch tenants via /login/complete so the target tenant is honored ([4ba13d4](https://github.com/iblai/os/commit/4ba13d4f3051c307aad30661ee9df65b72b5ff55))

## [0.158.1](https://github.com/iblai/os/compare/v0.158.0...v0.158.1) (2026-09-29)

### Refactors

- **edit-mentor:** add a thin Disclaimers tab wrapper over the SDK AgentDisclaimersTab ([de49e1b](https://github.com/iblai/os/commit/de49e1bf5b51d07a2262d357f70286299b8d6b52))
- **edit-mentor:** mount the SDK-backed Disclaimers tab and delete the in-repo monolith ([e65eabe](https://github.com/iblai/os/commit/e65eabed63ab984e9b5ef7067acd2c1a2673387a))

### Chores

- **deps:** bump @iblai/iblai-js to 2.21.0 ([b2c4ed2](https://github.com/iblai/os/commit/b2c4ed2487664f681ed69a52d21dfd60f33649a5)), closes [#2102](https://github.com/iblai/os/issues/2102)
- **deps:** bump @iblai/iblai-js to 2.25.0 ([a6f48b5](https://github.com/iblai/os/commit/a6f48b589c138a632613ed35d88284ee33c6e5e3))
- **edit-mentor:** retarget e2e coverage to the wrapper and drop unused disclaimer aria strings ([ff438d2](https://github.com/iblai/os/commit/ff438d20186af6fc7ebc0d283b472426033130aa))

### Styles

- format CHANGELOG.md with prettier ([4a3b0d1](https://github.com/iblai/os/commit/4a3b0d18c7de1708287beabf5016bf383115429e))

## [0.158.0](https://github.com/iblai/os/compare/v0.157.0...v0.158.0) (2026-09-29)

### Features

- **embed:** switch tenant via the host auth flow in embeds ([158df5c](https://github.com/iblai/os/commit/158df5cd436d4f63fd64126aadccf7859535ad28))

## [0.157.0](https://github.com/iblai/os/compare/v0.156.0...v0.157.0) (2026-09-29)

### Features

- **embed:** hide logout and instructor switch in the embedded user profile ([06779a4](https://github.com/iblai/os/commit/06779a47f6121b7121704022e4f0b6d13a5d507f))

## [0.156.0](https://github.com/iblai/os/compare/v0.155.3...v0.156.0) (2026-09-29)

### Features

- **embed:** show the user profile in the embed navbar when the host opts in ([4ff9d75](https://github.com/iblai/os/commit/4ff9d7531c3b29d07df96105a5afe61cff8f7008))

## [0.155.3](https://github.com/iblai/os/compare/v0.155.2...v0.155.3) (2026-09-25)

### Chores

- **deps:** bump @iblai/iblai-js to 2.21.0 ([8488b35](https://github.com/iblai/os/commit/8488b359d10a7f2060e05df60ee786ecca8189c7)), closes [iblai/ibl-web-frontend#2105](https://github.com/iblai/ibl-web-frontend/issues/2105)
- **deps:** pin @iblai/iblai-js to 2.19.1 ([3490975](https://github.com/iblai/os/commit/349097519083f182df93b6f5ffa4c12517671305)), closes [#2400](https://github.com/iblai/os/issues/2400)

### Documentation

- **e2e:** correct coverage totals to 768 checkpoints ([4a6106a](https://github.com/iblai/os/commit/4a6106aa29d50a01fdea0cddd2cc17621e53e01a))
- **e2e:** record journey 73 tool-call paragraph checkpoints in coverage ([ba1fafd](https://github.com/iblai/os/commit/ba1fafd24afe4389ce968b9a607d2bd7f4cab9cb))

### Styles

- apply prettier to CHANGELOG ([7e38bf1](https://github.com/iblai/os/commit/7e38bf105d00b52fa3b8839d6d12c88ec2a5e8e0))

### Tests

- **e2e:** pin paragraph break across tool-call text blocks in journey 73 ([bcb9771](https://github.com/iblai/os/commit/bcb977142cd6c8bcf8085713f52b005afc7ced72))

## [0.155.2](https://github.com/iblai/os/compare/v0.155.1...v0.155.2) (2026-09-24)

### Bug Fixes

- **mentor:** adding fixes for the history and analytics transcript ([cb31932](https://github.com/iblai/os/commit/cb319322d4cb737c15271114ea950b2a0a7492b5))

## [0.155.1](https://github.com/iblai/os/compare/v0.155.0...v0.155.1) (2026-09-23)

### Bug Fixes

- **chrome-ext:** see and drive elements inside iframes and open shadow roots (1.1.1) ([026fb06](https://github.com/iblai/os/commit/026fb06a8f09c3fef433b92cc6cb24fd35a12cf3))

## [0.155.0](https://github.com/iblai/os/compare/v0.154.0...v0.155.0) (2026-09-23)

### Features

- analytics platform scope button implementation > test coverage ([77ac0a6](https://github.com/iblai/os/commit/77ac0a63abc363809bc17211523bcdbe7b6cd064))
- analytics platform scope button implementation implemented ([8981bb8](https://github.com/iblai/os/commit/8981bb83dca15e52096e3e315c7e00d8240b9959))
- analytics platform scope button implementation on progress ([bbd107e](https://github.com/iblai/os/commit/bbd107e785db26094fb5191a39a867230b6651eb))
- analytics platform scope implementation ([c45e4ca](https://github.com/iblai/os/commit/c45e4ca0a6761d172d126a99baa47e3feb47103f))
- analytics platform scope implementation ([086ae54](https://github.com/iblai/os/commit/086ae5473c5ef11b5bd2ed9518c0f7feccceb0c9))
- analytics platform scope redirection optimized to use navigation hook ([23cbaff](https://github.com/iblai/os/commit/23cbaffabcf1373b616a56928c993be53c63707b))
- analytics platform scope redirection optimized with skipping from provider mentor check ([463264a](https://github.com/iblai/os/commit/463264acdc070778ee3f47b9159eb917ec85bd71))
- analytics update > iblai-js bump ([317710d](https://github.com/iblai/os/commit/317710d24d6229dcf613efe7cbc21a0e47a67baa))
- explore UI revamp ([b4014b1](https://github.com/iblai/os/commit/b4014b1a7230a9a3daf3717e0cd08a6ea003ed2d))
- explore ui revamp > test coverage ([3192dee](https://github.com/iblai/os/commit/3192dee94c1a20c7465ba6a12acbea4a3e6fd922))
- explore ui revamp > test coverage ([4af5093](https://github.com/iblai/os/commit/4af5093c43ae9e63d9743ddc67fd317430c147f1))

### Bug Fixes

- **test:** unblock pre-push hook (worktree collection, Sentry mock types, layout coverage) ([c8e8cad](https://github.com/iblai/os/commit/c8e8cad3278ffd86cd54b65f09f58dad4333eb5d))

### Chores

- release 2.9.10 ([e358aec](https://github.com/iblai/os/commit/e358aece858f8fac0bd05fbe4b88033d73a6bc20))

## [0.154.0](https://github.com/iblai/os/compare/v0.153.0...v0.154.0) (2026-09-23)

### Features

- **agents:** expose showExploreMentors from useMentorSettings ([48abaeb](https://github.com/iblai/os/commit/48abaebff51be7627841d7fdd2130bacf06a5fc3))
- **agents:** show the Explore Agents section only when enabled ([8e290dc](https://github.com/iblai/os/commit/8e290dc5f5c5de4798b21063f1b1a2812f3d8e8d))
- **settings:** adopt iblai-js 2.17.0 and label Show additional agents ([f9e5b03](https://github.com/iblai/os/commit/f9e5b03520157d8cf9cec37ab624f4b38378446a))

### Bug Fixes

- **agents:** read show_reasoning RBAC-safely for non-owners ([ded719e](https://github.com/iblai/os/commit/ded719e6f9038bdb28b5502521e6ea8f0eb5d5a2))
- **settings:** title-case the Highlight In Featured Listings label ([22cb77d](https://github.com/iblai/os/commit/22cb77db108c316d5bec6a9fadd2bb2fdda5da8e))

### Documentation

- **e2e:** record journey 76 in coverage ([17c726c](https://github.com/iblai/os/commit/17c726c3ff59e1e11a3c427904f0defde99ccb36))
- **e2e:** record the LLM pin in the coverage conventions ([ea51d82](https://github.com/iblai/os/commit/ea51d82b69b5edfbd4222ef8dbb89e8d2c767dfa))

### Styles

- apply prettier to CHANGELOG.md ([1304a6f](https://github.com/iblai/os/commit/1304a6fda030125fa21b349f6bdd918d2c507a29))

### Tests

- **e2e:** add the suite-wide LLM constants ([df2d438](https://github.com/iblai/os/commit/df2d438f16c2a38353be5b88b163f5518b9cf2c6))
- **e2e:** cover the Show additional agents toggle (journey 76) ([1ce1ce0](https://github.com/iblai/os/commit/1ce1ce014c0ec3a6bf52800f041e139aef61741f))
- **e2e:** drop journey 52's OpenAI pins and widen its budgets ([72e863b](https://github.com/iblai/os/commit/72e863b44219bdcecedef94059828fc2aa579218))
- **e2e:** make selectProviderAndModel a no-op on the active model ([bf3644e](https://github.com/iblai/os/commit/bf3644e836b5439fb4990817960b390ac8a59abc))
- **e2e:** make sw-06 seed its own agent instead of silently passing ([117a964](https://github.com/iblai/os/commit/117a964ea27f1bffca131ea0da5dc24dec923c81))
- **e2e:** pin every mentor created by a test to ibl.ai Fast ([8385a4d](https://github.com/iblai/os/commit/8385a4d2fe44a70aa813819462aa1df348c29e39))
- **e2e:** route the remaining chat tests through a pinned mentor ([0cbb54a](https://github.com/iblai/os/commit/0cbb54ac8c69028fd71f806dd729f2f347dbd1a5))

## [0.153.0](https://github.com/iblai/os/compare/v0.152.0...v0.153.0) (2026-09-22)

### Features

- **history:** add attachment renderer for chat-history messages ([0b18990](https://github.com/iblai/os/commit/0b18990443793f61478fdfa5620286f0149ace49))

### Bug Fixes

- **history:** render uploaded files and images in the history tab ([66e516b](https://github.com/iblai/os/commit/66e516bd2120786ca6dc0a86888a9195ca3e05f6))

### Chores

- **format:** apply prettier to CHANGELOG and pr-gate workflow ([c3c0416](https://github.com/iblai/os/commit/c3c041681e7831de1986e40b84cdba1f7059d9b3))

## [0.152.0](https://github.com/iblai/os/compare/v0.151.1...v0.152.0) (2026-09-22)

### Features

- **mentor:** add AgreementsModal listing who accepted the user agreement ([2c51bde](https://github.com/iblai/os/commit/2c51bdee4ef19b223395aa64c1ddd670f489c8ce))
- **mentor:** open the agreements list from the Disclaimers tab ([0dfded5](https://github.com/iblai/os/commit/0dfded5084a0fa723d0612a56ba19b88ab6a89de))

### Refactors

- **mentor:** give the agreements dialog a short accessible description ([d385ca6](https://github.com/iblai/os/commit/d385ca69c84be849b59e8253dbfd74807aa4e710))

### Chores

- **deps:** bump @iblai/iblai-js to 2.15.0 ([d16bc3a](https://github.com/iblai/os/commit/d16bc3a0a1203e1f89f6c0c423ddde14e1564e18)), closes [#2092](https://github.com/iblai/os/issues/2092)

### Documentation

- **e2e:** register disc-15..disc-19 for the agreements dialog ([e92b667](https://github.com/iblai/os/commit/e92b667b5b5467989185294b10ebb933223b8f12))

### Styles

- format CHANGELOG.md with prettier ([b5533a0](https://github.com/iblai/os/commit/b5533a0f8a2b0416ef500131545b10fd4c867976))

### Tests

- **e2e:** cover the Disclaimers agreements dialog (journey 22-F) ([a26b629](https://github.com/iblai/os/commit/a26b629c50b1f8c68edd2c3d77c642544440775b))
- **mentor:** cover the agreements modal and the View Agreements gating ([40342be](https://github.com/iblai/os/commit/40342be2a3a1da590d3f0bc26fd898df9caeb51c))

## [0.151.1](https://github.com/iblai/os/compare/v0.151.0...v0.151.1) (2026-09-21)

### Bug Fixes

- **auth:** save current location as redirect-to before join-tenant ([42d62ec](https://github.com/iblai/os/commit/42d62ec36277bc8c9a8c85224dfb13e0d8c57afd))

## [0.151.0](https://github.com/iblai/os/compare/v0.150.2...v0.151.0) (2026-09-18)

### Features

- drive the browser from Cowork in the Chrome extension side panel (1.1.0) ([16d36ce](https://github.com/iblai/os/commit/16d36cefddb167d146450a3e7161b981c1ed897d))

### Bug Fixes

- refuse every password and payment field, not just unprefixed autocomplete tokens ([ada9a51](https://github.com/iblai/os/commit/ada9a51242ac6e2de106905d2467c0455f65f66d))

### Chores

- **tauri:** release app-v0.95.22 ([8c94a9f](https://github.com/iblai/os/commit/8c94a9f0506a45d1d3050cd598ca9c5827615887))
- update ext build command ([6256855](https://github.com/iblai/os/commit/6256855a063c9a6cea8c478820493186b93e8c99))

### Tests

- cover the extension's own permission answer and the card's server snapshot ([b8f955a](https://github.com/iblai/os/commit/b8f955abf164f8268f56026cf5ee5a88bf59bf02))

## [0.150.2](https://github.com/iblai/os/compare/v0.150.1...v0.150.2) (2026-09-17)

### Bug Fixes

- **e2e:** read notification tab state atomically in the auto-open test ([90a0030](https://github.com/iblai/os/commit/90a00308d930106e166c4fa7ef08028d44119c35))
- **tauri:** adding claude review fixes ([0554cf9](https://github.com/iblai/os/commit/0554cf93bea1a11941d99bbbe283f419f13cba3f))
- **tauri:** adding fix for the ios code and UI responsive ([4479dd5](https://github.com/iblai/os/commit/4479dd5a768d5338585ede5da374f3623c0e7905))

## [0.150.1](https://github.com/iblai/os/compare/v0.150.0...v0.150.1) (2026-09-17)

### Documentation

- **readme:** add Chrome Web Store extension to downloadables ([7801524](https://github.com/iblai/os/commit/7801524c7a7a098ed3d5f9461c64e1f60bb1f539))

## [0.150.0](https://github.com/iblai/os/compare/v0.149.2...v0.150.0) (2026-09-17)

### Features

- course_id passed to time tracker on lesson completion & grading ([33e8dad](https://github.com/iblai/os/commit/33e8dad981952100fba724800c2a6a84a832906c))

## [0.149.2](https://github.com/iblai/os/compare/v0.149.1...v0.149.2) (2026-09-17)

### Chores

- **deps:** bump @iblai/iblai-js to 2.12.2 ([0f018c7](https://github.com/iblai/os/commit/0f018c70337da0efc98a3ab2f81ddc3c7839e925))

## [0.149.1](https://github.com/iblai/os/compare/v0.149.0...v0.149.1) (2026-09-16)

### Bug Fixes

- **tauri:** adding fix for code review and ios permissions ([037ee3a](https://github.com/iblai/os/commit/037ee3a551c9911d28ed8fda24d1c9234fa34cb7))
- **tauri:** adding fix for icons, minimum os version & os platform for model id ([52b99db](https://github.com/iblai/os/commit/52b99db75b0ec34dec9bc9ef8d6ad01f537132f3))

### Chores

- **tauri:** release app-v0.95.21 ([e8da75b](https://github.com/iblai/os/commit/e8da75b45db2548915194fcf81799c3896b6dba9))

## [0.149.0](https://github.com/iblai/os/compare/v0.148.1...v0.149.0) (2026-09-16)

### Features

- credit deduction playwright test update ([8006b63](https://github.com/iblai/os/commit/8006b63bcef31d6637eb929fa97f87bd7248eff2))
- credit deduction playwright test update ([22c021f](https://github.com/iblai/os/commit/22c021f41054ecf834a8160fbb5c98d5b3e962d8))

## [0.148.1](https://github.com/iblai/os/compare/v0.148.0...v0.148.1) (2026-09-15)

### Chores

- bumped iblai-js to 2.12.0 ([76a75df](https://github.com/iblai/os/commit/76a75df54a0b36f6c8bc1891fb937e514c078937))

## [0.148.0](https://github.com/iblai/os/compare/v0.147.0...v0.148.0) (2026-09-15)

### Features

- **tauri:** code for ios and android ([c47715a](https://github.com/iblai/os/commit/c47715a15765c60daf4ba5bf4bd3f62defe99b83))

### Bug Fixes

- **mentor:** adding fixes for ios and android tauri ([255c792](https://github.com/iblai/os/commit/255c79242ea0404aaedbc93f0862c918ed415126))
- **mentor:** fixing for auto update mac app ([14a1573](https://github.com/iblai/os/commit/14a157369331bc3ea7d6fe9378480e33f84c426b))
- **mentor:** version bump for sdk ([d92bd76](https://github.com/iblai/os/commit/d92bd76ac6d20fff57c7c4330ac10f2bb98cc73d))
- **tauir:** adding more code review fixes for tauri ios and android ([25fa23a](https://github.com/iblai/os/commit/25fa23a00ba8db61402892442cbfb5d477de2e6a))
- **tauri:** adding fix for the remote code multiple chat session ([c53681d](https://github.com/iblai/os/commit/c53681d1054bf6dcf9da345aa980f05c023cd89d))
- **tauri:** adding fixes for the code mode, code review & auto update ([a7b02cd](https://github.com/iblai/os/commit/a7b02cd052b0c2dd3dcc3dcde36a5b1a6c38b1b3))
- **tauri:** adding fixes for the tauri issues ios android ([260ef53](https://github.com/iblai/os/commit/260ef53008139715d7ac5248cb6e898ab0d68028))
- **tauri:** fixing race condition when the app starts and thread for local llm ([75796cc](https://github.com/iblai/os/commit/75796ccc853a1d17d152dd8c67131d9503ed6492))

### Chores

- **tauri:** release app-v0.95.20 ([c704f42](https://github.com/iblai/os/commit/c704f4294471edde8446a3671820c80024c9f947))

## [0.147.0](https://github.com/iblai/os/compare/v0.146.3...v0.147.0) (2026-09-15)

### Features

- **mentor:** add useLlmProviderCatalogue hook ([8644f76](https://github.com/iblai/os/commit/8644f7621be738fa6e2ca9b94da8c85989b6ed8c))

### Refactors

- **mentor:** remove frontend llm provider map and bundled logos ([9a3ce7f](https://github.com/iblai/os/commit/9a3ce7f0722d183b6ab219fd60c8e272163934e3))
- **mentor:** render backend llm provider names and logos ([6fbcc60](https://github.com/iblai/os/commit/6fbcc60e8e0911bbbdc68f9d0b0acea85f3424e2))

### Chores

- **deps:** bump @iblai/iblai-js to 2.11.2 ([5476eb5](https://github.com/iblai/os/commit/5476eb565390caf696adafc8a3c49537be79f24e)), closes [iblai-platform#2502](https://github.com/iblai/iblai-platform/issues/2502)

### Documentation

- **e2e:** bump coverage for backend llm provider naming ([80a0bdc](https://github.com/iblai/os/commit/80a0bdc7059cda8856cb72848f1379f2b7d6c4a0))
- **e2e:** recount coverage summary after merging main ([35100cb](https://github.com/iblai/os/commit/35100cb56d8b4eed5268405d864a6f5d7f758ad9))

### Tests

- **chat:** expose the AI reply body via data-testid ([8164af4](https://github.com/iblai/os/commit/8164af4692ca3d67193cbe286f98ce134ebfd249))
- **e2e:** assert the ibl.ai provider card by label only ([319f02d](https://github.com/iblai/os/commit/319f02dbee94f0204819724575849d130836ec8a)), closes [#2318](https://github.com/iblai/os/issues/2318)
- **e2e:** cover backend llm provider naming and sandbox picker stacking ([a413a9f](https://github.com/iblai/os/commit/a413a9fd13258d8d9e681fc8d1d007abb268d520))
- **e2e:** make the journey 6 ibl.ai badge test own its mentor ([907d845](https://github.com/iblai/os/commit/907d845684f41935f2432b50e16fd86eca947572))
- **e2e:** scrape only the reply body in journey 12 sh-09 ([5d25ec9](https://github.com/iblai/os/commit/5d25ec9d9d0f2e8d5493e0a74c5332c93353e1ad))
- **e2e:** skip journey 52 tool-call checks when no tool_call frames arrive ([340656f](https://github.com/iblai/os/commit/340656fba631ff9f022800055027d11143c5834e))

## [0.146.3](https://github.com/iblai/os/compare/v0.146.2...v0.146.3) (2026-09-14)

### Tests

- **e2e:** direct-mentor-URL redirect invariant (Journey 32, mt-12..15) ([9868899](https://github.com/iblai/os/commit/98688996d42eb73a49c37b8c3372d8443abd0557))

## [0.146.2](https://github.com/iblai/os/compare/v0.146.1...v0.146.2) (2026-09-14)

### Bug Fixes

- **app:** render LanguagePreferenceSync at the top of the provider tree ([c10fcc9](https://github.com/iblai/os/commit/c10fcc9d586fd895a8f6fd06037c08855546d593))

## [0.146.1](https://github.com/iblai/os/compare/v0.146.0...v0.146.1) (2026-09-14)

### Bug Fixes

- **sso:** prefer localStorage redirect-to; only let embed URLs override ([3f87a7d](https://github.com/iblai/os/commit/3f87a7d81910481febab668c569b27b95a247525))

## [0.146.0](https://github.com/iblai/os/compare/v0.145.0...v0.146.0) (2026-09-14)

### Features

- **datasets:** report cloud-picker credential state from the hooks ([495ae38](https://github.com/iblai/os/commit/495ae386844c67ec63342fa6fa169ed0cc16f69f))
- **e2e:** add cloud picker locators to DatasetsTab page object ([ee85683](https://github.com/iblai/os/commit/ee8568322e05302c0cdf30ddae05ae0b631883a4))
- **i18n:** add the cloud-picker "not configured" label ([9430ec7](https://github.com/iblai/os/commit/9430ec7d686a5d141885afd562381deb0b1fc439))

### Bug Fixes

- **datasets:** disable cloud pickers the tenant has no credential for ([16090e3](https://github.com/iblai/os/commit/16090e368aa84328de61e57f8bc7e0ce93e0346b))
- **datasets:** keep the "not configured" hint out of the accessible name ([d7cb1db](https://github.com/iblai/os/commit/d7cb1db6a7c49883a81543830804190d7b1e03f2)), closes [#188](https://github.com/iblai/os/issues/188)
- **workflows:** clear the pending clicked-item timer on unmount ([8431f5e](https://github.com/iblai/os/commit/8431f5eb55780e637c2fd9ff6d2bbff8ec66d35f))

### Documentation

- **e2e:** add coverage entries for journeys 44 and 45 ([59c7c56](https://github.com/iblai/os/commit/59c7c56e421b9de2bc4de4a44c29cddc6380e5a7))
- **e2e:** describe journey 74's two-branch cloud-picker coverage ([2d8c36a](https://github.com/iblai/os/commit/2d8c36aafe34da1780831bb943841c5032fd1f12))

### Tests

- **e2e:** add a reader for the tenant's cloud integration credentials ([5db82e1](https://github.com/iblai/os/commit/5db82e1b5da839e55c77ccbdc659970588f389be))
- **e2e:** add journey 44 — datasets cloud pickers ([0ab87b5](https://github.com/iblai/os/commit/0ab87b5886a4622056633c53c47909940f439fa3)), closes [#1677](https://github.com/iblai/os/issues/1677)
- **e2e:** add journey 45 — dataset upload types ([899455e](https://github.com/iblai/os/commit/899455e4c921a610fc9954e548c97b14425ed681))
- **e2e:** add xlsx fixture for Excel dataset upload coverage ([a4fd999](https://github.com/iblai/os/commit/a4fd9991974b422ec214180d5dbd02fc7d7c8dd8))
- **e2e:** branch journey 74 on the tenant's credential state ([ae7d23f](https://github.com/iblai/os/commit/ae7d23f83ffc331a4b10c48739c8eed47be1f827))
- **e2e:** resolve journey 72's help URL from the app's runtime config ([e050e60](https://github.com/iblai/os/commit/e050e6073b6022303c1a3e9888634bf401a68c25))
- **hooks:** cover the OneDrive picker's SDK, OAuth and message paths ([449a690](https://github.com/iblai/os/commit/449a690ab933be4f1e5e758fed8ca20c5c0df724))

## [0.145.0](https://github.com/iblai/os/compare/v0.144.0...v0.145.0) (2026-09-13)

### Features

- **chat:** add download control with a scope picker dialog ([074ca65](https://github.com/iblai/os/commit/074ca6518c764410fe613d65ecd2cc6579840256))
- **chat:** add plain-text chat transcript builders ([c833901](https://github.com/iblai/os/commit/c833901e1349fadd0b25d8c490d39cff4e2f17ac))
- **chat:** show the download control in the AI message toolbar ([3debef6](https://github.com/iblai/os/commit/3debef65fe24111dc88a20c3bf3403ff74dad30e))
- **i18n:** add chat download strings ([b1806b5](https://github.com/iblai/os/commit/b1806b50d44566a22ec78c7ea064c00c96f789aa))

### Bug Fixes

- **e2e:** send messages through the role-agnostic composer locator ([e8a744c](https://github.com/iblai/os/commit/e8a744c505bfbc5220ecb0e035b239e4a3fe00a2))

### Chores

- **format:** apply prettier to CHANGELOG.md ([408b4e2](https://github.com/iblai/os/commit/408b4e2efff23c9f5737cfa1dc0ddc8e8c8e6cad))
- **format:** reapply prettier to CHANGELOG.md after the main merge ([77e1607](https://github.com/iblai/os/commit/77e16076a543c6d37811629100146e161e4cccc6))

### Documentation

- **e2e:** record the chat download checkpoints ([54f93c2](https://github.com/iblai/os/commit/54f93c225a28f114c7c5b2c311089570b754ea6a))

### Tests

- **e2e:** cover downloading a chat as plain text ([0292a13](https://github.com/iblai/os/commit/0292a13213192a9253729c25fa72bd0c41f258d0))

## [0.144.0](https://github.com/iblai/os/compare/v0.143.1...v0.144.0) (2026-09-13)

### Features

- **mentor:** move the duplicated Embed controls into Settings ([1cbb850](https://github.com/iblai/os/commit/1cbb8508851d38e2cee65227c821691dff3196ff))

### Bug Fixes

- **deps:** clear the high and critical advisories blocking the audit gate ([c0aab3a](https://github.com/iblai/os/commit/c0aab3a315a888651b5c4abf30fcc999a1d958dd)), closes [#2476](https://github.com/iblai/os/issues/2476)
- **e2e:** reach analytics Costs through the sidebar, not a tab ([d969750](https://github.com/iblai/os/commit/d969750aa579db7e62924699b720fc1fe8a5984a)), closes [#2476](https://github.com/iblai/os/issues/2476)
- **mentor:** stop an Embed save overwriting the Settings tab ([2337a91](https://github.com/iblai/os/commit/2337a91a0702c87e59c5e1b225d428d86df3bead))
- **test:** type the Sentry replayIntegration mock so main typechecks ([4295bdd](https://github.com/iblai/os/commit/4295bdd297496e841a7ce06f0c8ddd1ee704d3e7)), closes [#2476](https://github.com/iblai/os/issues/2476)

### Chores

- **deps:** bump @iblai/iblai-js to 2.10.2 ([a1e260f](https://github.com/iblai/os/commit/a1e260faff92037bd58608988dad1d28035a0e2b))
- **format:** normalise CHANGELOG bullet style ([3d98f97](https://github.com/iblai/os/commit/3d98f97578cf4744e29d24af75fb41f441c0ed80)), closes [#2476](https://github.com/iblai/os/issues/2476)

### Tests

- **e2e:** update the suite for the controls that moved to Settings ([8e0cf73](https://github.com/iblai/os/commit/8e0cf7388ace9cf6b7e2b1a13ec2979f593ac54a))
- **mentor:** cover the Embed payload fix and the new labels ([9bee2f2](https://github.com/iblai/os/commit/9bee2f2f7bda93dcbfa8569330ea0190476ad9aa))

## [0.143.1](https://github.com/iblai/os/compare/v0.143.0...v0.143.1) (2026-09-12)

### Bug Fixes

- **mentorai:** fix for the chat history ([656e016](https://github.com/iblai/os/commit/656e016534a7a6fb1e7813fd397ff83c52783ff5))

## [0.143.0](https://github.com/iblai/os/compare/v0.142.6...v0.143.0) (2026-09-11)

### Features

- **e2e:** add resource tracker with run ledger and loud-failure rule ([5fc8a60](https://github.com/iblai/os/commit/5fc8a607f84de98cb1973cde3d0e570267da7362))
- **e2e:** add run-level residue snapshot and teardown projects ([2123707](https://github.com/iblai/os/commit/2123707b4deb8ea967d1a3a7d154c4642a60fd4a))
- **e2e:** register every created mentor and project at creation ([25d9e33](https://github.com/iblai/os/commit/25d9e33b02f9ef277305dc032105e05735e41ec6))

### Bug Fixes

- **e2e:** delete tracked resources only in the run-level teardown ([a9999be](https://github.com/iblai/os/commit/a9999be041dff1aa876e1705f695acbb3747f682))
- **e2e:** dismiss the LLM selection dialog before picking a provider ([37e638b](https://github.com/iblai/os/commit/37e638b2cb7905c45183f710e8397316c28102a4))
- **e2e:** follow next links when the sweeper lists mentors ([30ee3c3](https://github.com/iblai/os/commit/30ee3c37c17003c24c8ecb9b9578fe28e945b342))
- **e2e:** give bare-navigate journeys their own mentor ([0670ff9](https://github.com/iblai/os/commit/0670ff946aa1acbc3731db2a068743874ae784cc))
- **e2e:** resolve the DM API base via DM_URL in project cleanup ([0c06ce3](https://github.com/iblai/os/commit/0c06ce32d4cbd49a62a153fbae25ee7a4bd1e192))
- **e2e:** run chat-privacy profile tests as the non-admin user ([f7bb902](https://github.com/iblai/os/commit/f7bb90252582c7fb8665c91535e8543b344de3df))
- **e2e:** run the stale sweepers on DM_URL and cover copied mentors ([6656aa1](https://github.com/iblai/os/commit/6656aa1c95a04d4a67ebe2392983ee911d16644c))
- **e2e:** wait for streaming to finish before asserting Read Aloud ([39e8309](https://github.com/iblai/os/commit/39e8309ffb5e95c6d8e604ef1f965ccdaf60e781))
- **e2e:** wait for the LTI link build before renaming it ([d7d0f1b](https://github.com/iblai/os/commit/d7d0f1be28d35b6b5cbba65e3a15a504d3d3c5d5))

### Chores

- prettier-format files inherited from main ([2d3638e](https://github.com/iblai/os/commit/2d3638ebaf040449eee1549a6925a1c95f1b508b))

### Documentation

- **e2e:** document run-end deletion and the new env flags ([dc1f2df](https://github.com/iblai/os/commit/dc1f2df522be486e5357a103f192f7af2c12ad98))
- **e2e:** document the cleanup architecture ([8dd39f2](https://github.com/iblai/os/commit/8dd39f2e2a7e745550189705e1a1ca3567e4bc03))

### Tests

- **e2e:** add per-journey residue bisect script ([47b495e](https://github.com/iblai/os/commit/47b495e953eaaa78e8eca357b7a915881e623fbc))
- **e2e:** drop inline cleanup from journeys now covered by the tracker ([1b4c529](https://github.com/iblai/os/commit/1b4c529ee7f91e853f08dadb93dbb8d0f67f0f9d))
- **e2e:** guard benchmark and ecommerce journeys on backend capability ([ae51ef0](https://github.com/iblai/os/commit/ae51ef0fa9822928016f8e6f99e75f4a03a2fc08))
- **e2e:** remove cleanup.spec.ts ([9499232](https://github.com/iblai/os/commit/9499232a4d228122a204404170337039eceff83c))

## [0.142.6](https://github.com/iblai/os/compare/v0.142.5...v0.142.6) (2026-09-10)

### CI

- build a PR test image on demand, without the e2e suite ([ede4100](https://github.com/iblai/os/commit/ede4100e7bf61ad8a1f51964e44fce711da94af5))
- let the PR image builder take an explicit ref ([589b6f5](https://github.com/iblai/os/commit/589b6f5b0f2d64114f977b59f6f2253662064722))

## [0.142.5](https://github.com/iblai/os/compare/v0.142.4...v0.142.5) (2026-09-10)

### Bug Fixes

- **tenant-switch:** complete auth handoff and pull in SDK loader-hang fix ([cf8c48c](https://github.com/iblai/os/commit/cf8c48caeb1ed28e98625e9ede7b9a59ec4b7895))

## [0.142.4](https://github.com/iblai/os/compare/v0.142.3...v0.142.4) (2026-09-10)

### Bug Fixes

- **deploy:** default a scheme-less NEXT_PUBLIC_ASSET_CDN to https:// ([05cb3b0](https://github.com/iblai/os/commit/05cb3b07759dd25b08e8ebfee8d9fa933c0465d1))

### Performance

- **sentry:** cut Session Replay recording cost and trace sampling ([a0908f0](https://github.com/iblai/os/commit/a0908f03cb01f78a64a0aa871443f340cd22b35a))

## [0.142.3](https://github.com/iblai/os/compare/v0.142.2...v0.142.3) (2026-09-09)

### Bug Fixes

- **e2e:** adding test fixme for history test ([4249278](https://github.com/iblai/os/commit/42492786cf479c716faa369d068d25f6e665e0b5))
- **mentor:** adding fixes for history, memory and canvas ([9e01e2c](https://github.com/iblai/os/commit/9e01e2ca04c967e372f4dff64c729048612786b3))

## [0.142.2](https://github.com/iblai/os/compare/v0.142.1...v0.142.2) (2026-09-09)

### Chores

- bump iblai-js to 2.9.7 ([5813323](https://github.com/iblai/os/commit/58133234470efdf8e277ff726f896fa8469b5971))

## [0.142.1](https://github.com/iblai/os/compare/v0.142.0...v0.142.1) (2026-09-09)

### Bug Fixes

- **chunk-error:** auto-reload N times then show a recoverable error page ([5df329b](https://github.com/iblai/os/commit/5df329bdfd7a4c0535e54f354d3a69cac0be64c2))

## [0.142.0](https://github.com/iblai/os/compare/v0.141.1...v0.142.0) (2026-09-08)

### Features

- agent based lesson completion > iblai-js bump ([3f41c06](https://github.com/iblai/os/commit/3f41c06f175f997e4dae297879f4c8f235495263))

### Chores

- untrack .claude/worktrees scratch dirs ([98bcd5d](https://github.com/iblai/os/commit/98bcd5d3084033c9d869704311e096edad619bc8))

## [0.140.6-patch-1](https://github.com/iblai/os/compare/v0.141.1...v0.142.0) (2026-09-04)

### Features

- agent based lesson completion > version patch org ([0b119c2](https://github.com/iblai/os/commit/0b119c2f11089a31ef5692f3bc87d8f9c13c0ae5))

## [0.139.0-patch-1](https://github.com/iblai/os/compare/v0.141.1...v0.142.0) (2026-09-03)

### Features

- agent based lesson completion ([0c80fd1](https://github.com/iblai/os/commit/0c80fd158521dddaffb50e473a5a6c28da67927c))
- agent based lesson completion ([e99baa5](https://github.com/iblai/os/commit/e99baa5dae9221251e5120714cd9f62815e96980))
- agent based lesson completion > iblai-js bump ([638a228](https://github.com/iblai/os/commit/638a22880cd5d7a642424d531ce476280b897e01))
- agent based lesson completion > version patch org ([6e906e7](https://github.com/iblai/os/commit/6e906e7e85f47e44c5ef20fa9d7c2a3336e3a103))

## [0.141.1](https://github.com/iblai/os/compare/v0.141.0...v0.141.1) (2026-09-07)

### Bug Fixes

- **markdown:** guard the unguarded position reads in @ziloen/remark-math ([a64576f](https://github.com/iblai/os/commit/a64576f7559d26485d040234138ff13d29fc425d)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** stop an em dash dragging prose into an autolink's host ([abb1c31](https://github.com/iblai/os/commit/abb1c311b11603534cf37e57b22e8e8500203535))

### Tests

- **e2e:** assert the voice capability toggle instead of skipping past it ([63fe161](https://github.com/iblai/os/commit/63fe1613773b0bba1071daf97f687d703ca2f726))
- **e2e:** give journey 48 its own agent and stop leaking journey 13's ([efdac49](https://github.com/iblai/os/commit/efdac49c6b1e48fd61b73e93baf87073686db9ff))
- **e2e:** let project chat settle on a reply or the User Agreement ([214dd59](https://github.com/iblai/os/commit/214dd59c3056f372cab9c8e4abc8e2ea9f82a731))
- **markdown:** cover the autolink crash the guard actually fixes ([85f4625](https://github.com/iblai/os/commit/85f4625db10f3d1225925fc9e034ac921a0f43de))

## [0.141.0](https://github.com/iblai/os/compare/v0.140.6...v0.141.0) (2026-09-04)

### Features

- **markdown:** convert document-mode LaTeX into markdown nodes ([8ee6fdc](https://github.com/iblai/os/commit/8ee6fdcc9dd02f09611ab657a1bdb8c5eeb472a4)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** render document-mode LaTeX in chat ([c310931](https://github.com/iblai/os/commit/c310931b75b2c865c98a7a7284a29870809aee3c)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** report KaTeX render failures to Sentry ([aef1a34](https://github.com/iblai/os/commit/aef1a34cfc8d8e75747317c99dfc78815103667a))
- **markdown:** report silent LaTeX conversion failures ([4495323](https://github.com/iblai/os/commit/4495323758e6c8f25e7d6979a624b8486f922e79)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** wrap bare-& display math in \begin{aligned} ([782f12d](https://github.com/iblai/os/commit/782f12dc9d4891d1dab7b282bf99b18f20bdd1d3))

### Bug Fixes

- **canvas:** sanitise markdownToHtml output ([4296621](https://github.com/iblai/os/commit/4296621e96ef5537fbf43dcebe3f50bc15b24dc4)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** keep the gallery generator out of the unit suite ([afa72e8](https://github.com/iblai/os/commit/afa72e80a3f594777cd881d5897c607485ac9cfd)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** restore chat-bubble typography, lists and images ([32b69a2](https://github.com/iblai/os/commit/32b69a2fb170a7c74bacf43adc7badb1c1e0118c)), closes [#2441](https://github.com/iblai/os/issues/2441)

### Refactors

- **canvas:** move markdownToHtml from marked to unified ([5feb2ff](https://github.com/iblai/os/commit/5feb2fff75ac22c3d5e0d37391753fe26730ebb1))
- **markdown:** delete the hand-rolled LaTeX preprocessor ([e2577d9](https://github.com/iblai/os/commit/e2577d9ee33f89a3a0a8dda921c7ae934ca2d629))
- **markdown:** render chat with Streamdown ([f37cf74](https://github.com/iblai/os/commit/f37cf7464f83c9dc251d5630f941ba3ee4fd3629))

### Chores

- **markdown:** add a render gallery generator ([2a9ce4f](https://github.com/iblai/os/commit/2a9ce4f1febe833fb762fe4a857bc0f0bc1e3fdc))
- **tailwind:** drop the dead streamdown content array ([6e8c37f](https://github.com/iblai/os/commit/6e8c37f72bf3827b290cb8809a0c6b6fa0de7f96)), closes [#2441](https://github.com/iblai/os/issues/2441)

### Documentation

- **e2e:** refresh journey 61 for the Streamdown pipeline ([5b9c074](https://github.com/iblai/os/commit/5b9c07491a4491738c6481b49a8b34357965f1b6)), closes [#2441](https://github.com/iblai/os/issues/2441)

### Tests

- **canvas:** pin the math round-trip through TipTap ([c4d73ae](https://github.com/iblai/os/commit/c4d73ae60d0edbe8c3dd2805113017b715ea6970)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** grow the render gallery and show canvas beside chat ([ae2cf56](https://github.com/iblai/os/commit/ae2cf5653b7d9b53a719f868d43b06cb642baa4b)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** rebuild the LaTeX corpus against the new pipeline ([b2b830e](https://github.com/iblai/os/commit/b2b830e4df049b3d937e26da741af6f85cbb7c59))

### Build

- **deps:** add rehype-sanitize and @types/mdast ([d869554](https://github.com/iblai/os/commit/d86955449bd29bd9ca27afb1d46a4432e831f166)), closes [#2441](https://github.com/iblai/os/issues/2441)
- **markdown:** swap the markdown stack to Streamdown and @ziloen/remark-math ([386df85](https://github.com/iblai/os/commit/386df856be7e293c709e5b9458ea21f97152b686))

## [0.140.6](https://github.com/iblai/os/compare/v0.140.5...v0.140.6) (2026-09-04)

### Bug Fixes

- **embed:** only save and reload when the host's auth data actually changed ([6a49601](https://github.com/iblai/os/commit/6a496012fdb7547622fb41eb203a1c161edad03d)), closes [os#484](https://github.com/iblai/os/issues/484)

## [0.140.5](https://github.com/iblai/os/compare/v0.140.4...v0.140.5) (2026-09-04)

### Bug Fixes

- **embed:** do not write the shared auth cookies from inside an iframe ([4563352](https://github.com/iblai/os/commit/4563352d17cf3d11e3c05f39d341f4d4ea38add2))

## [0.140.4](https://github.com/iblai/os/compare/v0.140.3...v0.140.4) (2026-09-04)

### Bug Fixes

- **e2e:** fixing e2e tests for 66 and 71 journeys ([74ac324](https://github.com/iblai/os/commit/74ac32408261f1555741ac487d3f5c58461efb2f))

## [0.140.3](https://github.com/iblai/os/compare/v0.140.2...v0.140.3) (2026-09-04)

### Bug Fixes

- **embed:** accept auth data sent as a JSON string from the host ([c57f250](https://github.com/iblai/os/commit/c57f25056cb3eaecf251401ccc8312b855aec37f))

## [0.140.2](https://github.com/iblai/os/compare/v0.140.1...v0.140.2) (2026-09-04)

### Chores

- **deps:** bump iblai-js to 2.8.3 ([a362126](https://github.com/iblai/os/commit/a3621266f019da211272c3209498a9bf8b7728ec))
- **deps:** bump iblai-js to 2.8.4 ([9fd9a3b](https://github.com/iblai/os/commit/9fd9a3bff5c7561a1a37e50e0dc1ac1e1ce6e3c9))

## [0.140.1](https://github.com/iblai/os/compare/v0.140.0...v0.140.1) (2026-09-03)

### Bug Fixes

- **embed:** fall back to '\*' when the referrer is our own origin ([ae68842](https://github.com/iblai/os/commit/ae68842f43db9b44133bf19f174dddd44b3bc8cc))

## [0.140.0](https://github.com/iblai/os/compare/v0.139.0...v0.140.0) (2026-09-03)

### Features

- **code-mode:** removed pre-tool narration in the reply ([73e8962](https://github.com/iblai/os/commit/73e896299a328a7691f857b8f99c2e8a546c9f68))

### Chores

- **tauri:** release app-v0.95.19 ([6da75d2](https://github.com/iblai/os/commit/6da75d2ff824224af37ebe8b33b6f0d6b9a4b180))

## [0.139.0](https://github.com/iblai/os/compare/v0.138.2...v0.139.0) (2026-09-03)

### Features

- **chat:** recover from chat 401s by refreshing the DM token ([ca9c23a](https://github.com/iblai/os/commit/ca9c23a6b9590841211380fa76e55089973fde24))

### Chores

- **deps:** bump iblai-js to 2.8.1 ([b0bd262](https://github.com/iblai/os/commit/b0bd26282300425110bde8bc31070c8e67b20dcc))
- **deps:** lift the browserslist and fast-uri floors past their advisories ([f2405b3](https://github.com/iblai/os/commit/f2405b330ac0ec56b77fa6f5a1a66ae4e52de5bb))

## [0.138.2](https://github.com/iblai/os/compare/v0.138.1...v0.138.2) (2026-09-02)

### Bug Fixes

- **pr-gate:** defer only to a sibling run that is still running ([4573a38](https://github.com/iblai/os/commit/4573a38b452eeea108335d941e122fa86cfcb824)), closes [lms#232](https://github.com/iblai/lms/issues/232)

## [0.138.1](https://github.com/iblai/os/compare/v0.138.0...v0.138.1) (2026-09-02)

### Bug Fixes

- **pr-gate:** derive the verdict from the E2E job, not the workflow conclusion ([52500ff](https://github.com/iblai/os/commit/52500ffac2c662a6a5ebbd73f3c41a98c0dca16e)), closes [lms#232](https://github.com/iblai/lms/issues/232)

## [0.138.0](https://github.com/iblai/os/compare/v0.137.1...v0.138.0) (2026-09-02)

### Features

- **code-mode:** ships the guidance as AGENTS.md instead of proxy body injection ([543e4cd](https://github.com/iblai/os/commit/543e4cd4934a3b7edad6ac5dc21c1319ea47d2c4))

### Chores

- **tauri:** release app-v0.95.18 ([c54d361](https://github.com/iblai/os/commit/c54d361d16f59beeef746744c0248a9943eef85f))

### Tests

- **code-mode:** prove the pinned opencode loads the AGENTS.md guidance on every agent turn ([03be8ef](https://github.com/iblai/os/commit/03be8ef22f9e370c7858a3cc548ad2880d71e98e))

## [0.137.1](https://github.com/iblai/os/compare/v0.137.0...v0.137.1) (2026-09-01)

### Performance

- **bundle:** lazy-load syntax highlighter and LiveKit off the main chat path ([05844e9](https://github.com/iblai/os/commit/05844e9429c4f7d7b745f6a8bca564709cca6296))

## [0.137.0](https://github.com/iblai/os/compare/v0.136.1...v0.137.0) (2026-09-01)

### Features

- **chat:** add the working indicator component ([8620fab](https://github.com/iblai/os/commit/8620faba413b9dbc9d447f738d7b1bf0d591ec4d))
- **chat:** show the working indicator for the in-flight turn ([cfc0f00](https://github.com/iblai/os/commit/cfc0f00837f59a17be307856af02e42ab98983d5))
- **i18n:** add working indicator copy ([230dfe5](https://github.com/iblai/os/commit/230dfe5f0f3c36a2f54004fe6c2fb57fba36f93f))

### Refactors

- **chat:** extract the agent message frame ([5531d0c](https://github.com/iblai/os/commit/5531d0c5744b25f5283e1adaa93f601f925d4113))
- **chat:** let the disclosure rows report their own liveness ([593d0d5](https://github.com/iblai/os/commit/593d0d514a360e0fe86034988eb022d17f68e434))

### Styles

- **changelog:** apply prettier formatting ([022f689](https://github.com/iblai/os/commit/022f689ca78e4078e0d4f3d4a21f48945c257050))

### Tests

- **e2e:** cover the agent working indicator ([6d64c73](https://github.com/iblai/os/commit/6d64c731f91cbf1e2ba5fbb820906cb0475195ae))
- **e2e:** give journey 50 its own mentor instead of an auto-resolved one ([0b9b068](https://github.com/iblai/os/commit/0b9b068b9ae29923f3f7fa5fe901d45d2e5f2d6e))
- **e2e:** stop journey 50's fast path treating a "user" source as broken ([a335d6b](https://github.com/iblai/os/commit/a335d6b202732c45c062f6807c858d01c7175862))

## [0.136.1](https://github.com/iblai/os/compare/v0.136.0...v0.136.1) (2026-09-01)

### Bug Fixes

- **mentorai:** guard voice recording against invalid audio uploads ([831db8e](https://github.com/iblai/os/commit/831db8e02fe0af4f58379b9637967a363e756a23))
- **mentorai:** stop the dictation timer when the recorder errors ([c7c41ec](https://github.com/iblai/os/commit/c7c41ec84be34ef158557431de61600951ac7da4))

### Tests

- **e2e:** cover voice-to-text permission denial, append and short-recording guard ([24518ea](https://github.com/iblai/os/commit/24518ea511b8660bb536c64ad2e0422837e63727))
- **mentorai:** cover voice recording guards and failure paths ([bb51db7](https://github.com/iblai/os/commit/bb51db76fd22d83c98264837eb6691d08bdc7f47))
- **mentorai:** cover voice transcript insertion into the composer ([19cb932](https://github.com/iblai/os/commit/19cb93228924bdd9a0690d9ffdfa9a6045b0e8d2))

## [0.136.0](https://github.com/iblai/os/compare/v0.135.1...v0.136.0) (2026-09-01)

### Features

- **edit-mentor:** source the LLM tab from the SDK AgentLLMTab ([f721364](https://github.com/iblai/os/commit/f7213647c5d0bdbcc67a864d2a50acf84307999f))

### Bug Fixes

- **mentor:** gate Access tab mutating controls on share_mentor ([ef8f3de](https://github.com/iblai/os/commit/ef8f3deaf41ae6365e901df634ed2f48f5c96bf9))
- **nav-bar:** show the model's name instead of its wire key ([e1d50f7](https://github.com/iblai/os/commit/e1d50f76fa131de582ad129bc103ad7f597e8d3d))

### Refactors

- **edit-mentor:** delete the in-repo LLM tab ([26ef2b6](https://github.com/iblai/os/commit/26ef2b68a11d75a7e1a7aef3693029b5cc33f1dd))
- **nav-bar:** open the SDK LLM tab from the model selector ([40a4d23](https://github.com/iblai/os/commit/40a4d23f24fc4166271c9cffe5e3a881fac3c595))

### Chores

- **deps:** bump @iblai/iblai-js to 2.7.2 ([99b4f6c](https://github.com/iblai/os/commit/99b4f6c2da8017475969f05429e828c39d711653))

### Tests

- **access-tab:** cover share_mentor gating in the access panels ([253afd1](https://github.com/iblai/os/commit/253afd1db8d695835856a0a81f8e8150f059fb61))
- **access-tab:** exercise the real RBAC engine for share_mentor ([6458ef4](https://github.com/iblai/os/commit/6458ef4341aab670cf443b496e581aba3f5e0d0f))
- **e2e:** cover the nav-bar model label and selector modal ([a641dbe](https://github.com/iblai/os/commit/a641dbe6cf9de6a6dfe458ced69a86f10462993e))

## [0.135.1](https://github.com/iblai/os/compare/v0.135.0...v0.135.1) (2026-09-01)

### Bug Fixes

- **providers:** guard undefined unwrap result from mentor public settings ([e7d5672](https://github.com/iblai/os/commit/e7d567286589a8d0670b11b8ffae49c2df599bfb))

### Chores

- **format:** apply prettier to CHANGELOG.md ([3d703c3](https://github.com/iblai/os/commit/3d703c3926594a29abc5a5aff0f62f90d6360f34))

### Tests

- **providers:** cover undefined unwrap result from mentor public settings ([555ec71](https://github.com/iblai/os/commit/555ec71abee8978b3472581b512fbc35d6cfbfc0))

## [0.135.0](https://github.com/iblai/os/compare/v0.134.1...v0.135.0) (2026-08-31)

### Features

- add support for altnative domains for code mode ([34b49ad](https://github.com/iblai/os/commit/34b49ad2c6e000c7b41dc2ec0ba254f858ace4e4))
- **code-mode:** approval modes, per-mentor workspaces, auto-minted platform key, broader sandbox ([4e86638](https://github.com/iblai/os/commit/4e86638bae227cf935464ea58a94ab09b88d0e62))
- **code-mode:** teach the agent IBLAI_API_KEY doubles as an OpenAI api key for apps it builds, never for its own inference ([0932dbf](https://github.com/iblai/os/commit/0932dbf7546208d28a8fcaad315c85c25090e165))
- fix code mode for vercel and stripe integration ([24e675b](https://github.com/iblai/os/commit/24e675b224708916a6ddbbb87be007efd060715a))
- **tauri-app:** add auto port allocation ([753c707](https://github.com/iblai/os/commit/753c707f864adca17f4e2240ef783b9b2915d006))

### Chores

- bump sdk version ([e728122](https://github.com/iblai/os/commit/e7281225b40f01f9f8edaf9482a744eca38e2b13))
- **tauri:** release app-v0.95.17 ([250a759](https://github.com/iblai/os/commit/250a75965797f5953b670c5efc6913d0fc3ff37a))

## [0.134.1](https://github.com/iblai/os/compare/v0.134.0...v0.134.1) (2026-08-31)

### Bug Fixes

- **e2e-test:** fixing flaky test for sandbox canvas ([896a8c0](https://github.com/iblai/os/commit/896a8c0b23b0d82ca31604d72a98afe841c82e91))
- **e2e:** fix for the e2e test for skills rbac ([758711d](https://github.com/iblai/os/commit/758711d99bb5a411f60fd9509813e81396151b5d))
- **mentor:** adding rbac for skills and test fixes ([0699128](https://github.com/iblai/os/commit/06991284912bee6a9da04c0107a41480a2f7c478))

## [0.134.0](https://github.com/iblai/os/compare/v0.133.0...v0.134.0) (2026-08-31)

### Features

- **mentor:** add a save-only button to the embed tab ([6e1f049](https://github.com/iblai/os/commit/6e1f049305085c3c599866fba7dd78623d109157))

### Bug Fixes

- **mentor:** fetch embed bubble thumbnail from dm endpoint, not axd ([e897829](https://github.com/iblai/os/commit/e89782953ea0925a1b03928c74fd7712656f9202))
- **mentor:** persist custom embed launcher icon across refresh ([61a014b](https://github.com/iblai/os/commit/61a014b7288f98c582e09ba973ca780144e9d0e7))
- **mentor:** persist removal of the custom embed icon ([394011f](https://github.com/iblai/os/commit/394011fd98e455eb5a6e68efac00e51d1d38379a))

### Reverts

- **embed:** remove save button from embed tab ([4638a28](https://github.com/iblai/os/commit/4638a2816e960fbbbc636866e6669761db6da5b7))

### Tests

- **e2e:** cover embed custom icon persistence and removal ([6b66dd6](https://github.com/iblai/os/commit/6b66dd6bfafc54f2e204cf2c5f3bde314d273b39)), closes [#789](https://github.com/iblai/os/issues/789)
- **mentor:** cover embed icon persistence, thumbnail, and save button ([8ab1cc1](https://github.com/iblai/os/commit/8ab1cc1e438bf2f0798bc094bf7d1d2f385c9ca3))

## [0.133.0](https://github.com/iblai/os/compare/v0.132.1...v0.133.0) (2026-08-31)

### Features

- **config:** expose a configurable documentation URL ([19dda4c](https://github.com/iblai/os/commit/19dda4c35f3d51db8b57fcc90f38816548716255))
- **embed:** carry show-close-button through the embed context ([85d998e](https://github.com/iblai/os/commit/85d998ed86be12f8a57af9a792241ceebb731f2c))
- **hooks:** add useHelpCenter to resolve help and documentation destinations ([4f97c84](https://github.com/iblai/os/commit/4f97c84feb1e897fa7040c6b02c5d20b532a0684))
- **hooks:** add useShowCloseButton to gate the embed close control ([8fe47a6](https://github.com/iblai/os/commit/8fe47a65675b6661d74c484e25c201ad5b6079e6))

### Bug Fixes

- **e2e:** correct journey totals in coverage.json summary ([59b5430](https://github.com/iblai/os/commit/59b54302df207b05ba04154d94e56073ed5cf817))
- **e2e:** read notification tab state from the panel, not the trigger ([c02da17](https://github.com/iblai/os/commit/c02da1769b519e26822afaba7d284fc1cf2b0a3b))
- **e2e:** restore tenant metadata to absent-equivalent values ([8f56a81](https://github.com/iblai/os/commit/8f56a812998db43afc39e2ad543061f30e54ec4e))
- **e2e:** stop journey 52 racing the reasoning stream's transient labels ([34037cb](https://github.com/iblai/os/commit/34037cb57be8d67e31382d77d50cacffccabaaf5))
- **e2e:** stop journeys 02 and 70 assuming the help control is visible ([a5d21d4](https://github.com/iblai/os/commit/a5d21d42f2824b93ea5146f6a1716ab8a5c21f71))
- **embed-nav-bar:** hide the close control unless the host opts in ([9decd81](https://github.com/iblai/os/commit/9decd81210f2e240ce1bda3acda9a026cb4b1441))
- **embed-nav-bar:** share help resolution and drop inert controls ([952d536](https://github.com/iblai/os/commit/952d536a29571c28a35e32a9b0ad7d8f1284303c))
- **free-trial-dialog:** resolve the support email from tenant settings ([49dca40](https://github.com/iblai/os/commit/49dca4085e91d7612bed8a0e35a6966429cd4cec))
- **sidebar:** resolve the support link instead of hardcoding it ([24b0917](https://github.com/iblai/os/commit/24b091774fbac1eda63f5a58ec08f84791aa4ef2))
- **test:** remove duplicate web-containers mock in chat-input-form ([377bfcb](https://github.com/iblai/os/commit/377bfcbaefa9009abb94967d770d80857f7f5cce))

### Refactors

- **e2e:** make journey 72 read-only against the shared tenant ([a31668c](https://github.com/iblai/os/commit/a31668c01c1a3810300af24a19bb86d0b30fe880))

### Chores

- **deps:** bump @iblai/iblai-js to 2.6.1 ([49d100b](https://github.com/iblai/os/commit/49d100b2ad2135b3f52c6345b2f238391627accf))

### Tests

- **e2e:** cover support link and help centre resolution ([6fe7c7a](https://github.com/iblai/os/commit/6fe7c7a25b880cd6deec3ca09be3c5de1f5e268a))
- **e2e:** read tenant config from the app's own traffic in journey 72 ([7d10d5b](https://github.com/iblai/os/commit/7d10d5b9557c55861792bc4bddab2405227a9b67))

## [0.132.1](https://github.com/iblai/os/compare/v0.132.0...v0.132.1) (2026-08-27)

### Bug Fixes

- **ci:** remove the paths filter that deadlocks the required PR Validation check ([9bbb9b0](https://github.com/iblai/os/commit/9bbb9b030810a4783ee02b843ff6fe9e03170e77)), closes [os#462](https://github.com/iblai/os/issues/462)

## [0.132.0](https://github.com/iblai/os/compare/v0.131.0...v0.132.0) (2026-08-27)

### Features

- **mentor:** adding sandbox and canvas upgrades ([1f9373d](https://github.com/iblai/os/commit/1f9373dcb8a7627868c4d45b4d93deffd8c62774))

### Bug Fixes

- **mentorai:** adding test for artifacts ([9ec855e](https://github.com/iblai/os/commit/9ec855efeed21b32291a57915e1baa62aa60467d))

## [0.131.0](https://github.com/iblai/os/compare/v0.130.4...v0.131.0) (2026-08-25)

### Features

- **datasets:** render SDK AgentDatasetsTab via OS host wrapper ([d16975e](https://github.com/iblai/os/commit/d16975e388ee2567ea37eb20cfa1e3aeacd2192c))
- **navigate:** add replace option and datasets URL param cleanup ([36ca9b1](https://github.com/iblai/os/commit/36ca9b1dddd873d805f2130d814cc23425daa1f2))

### Bug Fixes

- **e2e:** bound mentor cleanup to a time budget ([d0f351f](https://github.com/iblai/os/commit/d0f351fbbadcc20b14062b2564dff22fac652467))
- **e2e:** cache failed DM API base lookups ([3043c1d](https://github.com/iblai/os/commit/3043c1d423734e2968ae024322c57e616719743b))
- **e2e:** make the training wait best-effort ([c80a4ab](https://github.com/iblai/os/commit/c80a4ab919d28fbde2d84c92ae2ca6da3a8e29fa))
- **e2e:** retry pagination clicks through the disabled window ([84bd38c](https://github.com/iblai/os/commit/84bd38c49d991fc53b7b2d2a7645dc31bd842f00))
- **e2e:** stop mentor cleanup silently no-opping ([c1ad4f5](https://github.com/iblai/os/commit/c1ad4f5093bc6353cadf63197f8e3d2a64a9b17a))

### Chores

- **format:** normalize prettier drift in generated changelog, docs and workflow ([9438df8](https://github.com/iblai/os/commit/9438df83df40abf4869c5c7f4c9821c909b0ea70))

### Documentation

- **e2e:** describe the self-seeded datasets pagination fixture ([0f4ecf4](https://github.com/iblai/os/commit/0f4ecf447b0d20330b50cbe11f764d46208bdb8d))

### Tests

- **e2e:** add API-based dataset seeding helpers ([e212396](https://github.com/iblai/os/commit/e2123968a4b8fa745089ce22f301dbd8fc89c024))
- **e2e:** cover datasets tab URL query-string sync ([0646075](https://github.com/iblai/os/commit/06460754db3b21614b6fa91c91589a54b6dbbf57))
- **e2e:** resolve the DM API base at runtime ([c0d588d](https://github.com/iblai/os/commit/c0d588ddaa1beec8e5d740651540ecbe0ab8a766))
- **e2e:** self-seed the datasets pagination fixture ([4cac365](https://github.com/iblai/os/commit/4cac3651d7acbb6bc2cd09153df0c725410334a9))
- **edit-mentor:** mock AgentDatasetsTabWrapper in modal tests ([1eb1513](https://github.com/iblai/os/commit/1eb1513a09e272c058ecfd11dd28920f55c0ee9a))
- **navigate:** add DATASETS_TAB_URL_PARAMS to constants mock ([2665296](https://github.com/iblai/os/commit/2665296c3a93151c38119d169205c1290e362341))

## [0.130.4](https://github.com/iblai/os/compare/v0.130.3...v0.130.4) (2026-08-25)

### Bug Fixes

- **embed:** stop the Embed tab preview flipping the app into embed mode ([acf3608](https://github.com/iblai/os/commit/acf36086717002de7734f6f1e074d2614e86f364))

### Refactors

- **embed:** hoist embed query-param names into QUERY_PARAMS ([40bc1dd](https://github.com/iblai/os/commit/40bc1dd00c6a1ceb9d59b0751d4079b334309680))

### Chores

- **format:** normalise CHANGELOG bullets to prettier style ([98df428](https://github.com/iblai/os/commit/98df428e97ab6c41c319227684faca93929c9128))

### Tests

- **e2e:** add journey 70 for the embed-preview embed-mode leak ([9ad9d23](https://github.com/iblai/os/commit/9ad9d238e10dba37ae2ed455dda3658cec8fa6d9))
- **embed-tab:** define QUERY_PARAMS in the @/lib/constants mock ([c3e3000](https://github.com/iblai/os/commit/c3e3000478e0a929110b704ce44bddbeeb33508d))

## [0.130.3](https://github.com/iblai/os/compare/v0.130.2...v0.130.3) (2026-08-25)

### Documentation

- say "agent", not "mentor", in prose ([9de1c5f](https://github.com/iblai/os/commit/9de1c5f4c28e984b8ca526e985ec60a555b63edf))
- title every page in Title Case ([2634a1b](https://github.com/iblai/os/commit/2634a1b3fb96b5113344380eacb1b135061bec56))

## [0.130.2](https://github.com/iblai/os/compare/v0.130.1...v0.130.2) (2026-08-25)

### Chores

- **deps:** bump @iblai/iblai-js to 2.5.11 ([e406cb4](https://github.com/iblai/os/commit/e406cb4d1aad0df9aa44bb4ea25ec2f9b9aa9471))

## [0.130.1](https://github.com/iblai/os/compare/v0.130.0...v0.130.1) (2026-08-24)

### Chores

- **tauri:** release app-v0.95.16 ([bb25012](https://github.com/iblai/os/commit/bb250126d438c7394d2354ab3abb5de90ed39dda))

## [0.130.0](https://github.com/iblai/os/compare/v0.129.2...v0.130.0) (2026-08-21)

### Features

- add stripe and vercel support for code mode ([690e112](https://github.com/iblai/os/commit/690e112a5294e446983adfc540454980ded5014f))

### Bug Fixes

- **code-mode:** enable auto deploy ([e613bfd](https://github.com/iblai/os/commit/e613bfd2f8808c30c3c70f205f9951f0dc83fd03))

### Chores

- **tauri:** release app-v0.95.15 ([f3bcd7b](https://github.com/iblai/os/commit/f3bcd7b899fe5f894b4dc459f4206580850e27ae))
- update prompt ([9c111ba](https://github.com/iblai/os/commit/9c111ba2e66bac30c5842fdfc77c367a17b9ba07))

## [0.129.2](https://github.com/iblai/os/compare/v0.129.1...v0.129.2) (2026-08-20)

### Bug Fixes

- **csp:** allow api.github.com in connect-src ([4a945ad](https://github.com/iblai/os/commit/4a945ad15dbb88fe8bdb1cd71a88b9235992120f))

### Styles

- apply prettier to CHANGELOG and deployment doc ([053caa2](https://github.com/iblai/os/commit/053caa25a8c81eae5a9c628e43e6e3a89d16e1b8))

### Tests

- **csp:** cover asset-CDN and partner-host branches ([decfa62](https://github.com/iblai/os/commit/decfa6267340f0c93df89ba36c9578928c2378c1))

## [0.129.1](https://github.com/iblai/os/compare/v0.129.0...v0.129.1) (2026-08-20)

### Bug Fixes

- **embed:** persist embed-mode params so they survive hard navigations ([3284b09](https://github.com/iblai/os/commit/3284b09bf95bb9374cba8274b489f0afeebb63cc))

## [0.129.0](https://github.com/iblai/os/compare/v0.128.8...v0.129.0) (2026-08-19)

### Features

- **mentor:** adding spend caps for agents ([3836cf8](https://github.com/iblai/os/commit/3836cf8a029cd45f588986c64bf932a198eedf7b))

### Bug Fixes

- **e2e:** adding fix for the privacy tab test ([afbc7ea](https://github.com/iblai/os/commit/afbc7ea39673cebbe4d00b2ce81afc243cdc05b8))
- **mentor:** adding fix for vulnerabilites ([2541d58](https://github.com/iblai/os/commit/2541d583524e6259b1ee15bdd6a00b52faaea46f))
- **mentor:** e2e test fixes for billing ([3536a4b](https://github.com/iblai/os/commit/3536a4ba16a5a0747bbc309fb7a8a3666f661afc))
- **mentor:** fixing conflicts issues ([f64f54f](https://github.com/iblai/os/commit/f64f54f6ea7f05dfe0209e4898398288dafdc455))
- **mentor:** fixing some mock and config files ([b9fc4c4](https://github.com/iblai/os/commit/b9fc4c44d5a387e974c7c29f96e414dd0218ac1e))

## [0.128.8](https://github.com/iblai/os/compare/v0.128.7...v0.128.8) (2026-08-19)

## [0.128.7](https://github.com/iblai/os/compare/v0.128.6...v0.128.7) (2026-08-19)

## [0.128.6](https://github.com/iblai/os/compare/v0.128.5...v0.128.6) (2026-08-19)

## [0.128.5](https://github.com/iblai/os/compare/v0.128.4...v0.128.5) (2026-08-19)

## [0.128.4](https://github.com/iblai/os/compare/v0.128.3...v0.128.4) (2026-08-19)

### Documentation

- add per-surface self-hosting deployment guide; hide Chrome download until store approval ([c549ff8](https://github.com/iblai/os/commit/c549ff8477e119f6d0f41c39db85996a8d2cfc3a))

## [0.128.3](https://github.com/iblai/os/compare/v0.128.2...v0.128.3) (2026-08-19)

### Chores

- **chrome-ext:** prepare Chrome Web Store submission ([1ab4027](https://github.com/iblai/os/commit/1ab40272337fd9f2ff952be8ef5033292dd8edb4)), closes [#432](https://github.com/iblai/os/issues/432)

## [0.128.2](https://github.com/iblai/os/compare/v0.128.1...v0.128.2) (2026-08-19)

### Bug Fixes

- **code-mode:** attach learner_id to compat-proxy calls and surface upstream 402 as the credit UX ([8659bb6](https://github.com/iblai/os/commit/8659bb6c61868b7e98751053d308b87e589f2119))

### Chores

- **tauri:** release app-v0.95.14 ([923121c](https://github.com/iblai/os/commit/923121cdb927f88d5e0620d2141cf6f143c4fdba))

### Tests

- fix failed tests ([8a23269](https://github.com/iblai/os/commit/8a2326967d92fc2c8abc931d6547a35a40c2417b))

## [0.128.1](https://github.com/iblai/os/compare/v0.128.0...v0.128.1) (2026-08-18)

### Chores

- **deps:** bump @iblai/iblai-js to 2.5.1 ([f28d824](https://github.com/iblai/os/commit/f28d82446e2739cf1a009f21dbe8e157df4378e4))

## [0.128.0](https://github.com/iblai/os/compare/v0.127.0...v0.128.0) (2026-08-18)

### Features

- add skill support for code mode ([4bf93d8](https://github.com/iblai/os/commit/4bf93d82e0ec5685932b1bba6e00ac1cbbf5785e))
- finish sandboxing and skills for code mode and added tests ([082d97c](https://github.com/iblai/os/commit/082d97ce4ad6a9e7d751d4909b09738b98cc1a25))

### Bug Fixes

- simplify code mode testing ([ad24662](https://github.com/iblai/os/commit/ad246623b53106c0df38a55b0f316fefae40b3db))
- tell the code mode agent to correctly configure .env ([1ecf320](https://github.com/iblai/os/commit/1ecf320dde02a729212198bba5e37b6f40d971a9))

### Chores

- fix `pnpm audit` ([28c8571](https://github.com/iblai/os/commit/28c8571a42dd447bbe69e0d7adb74d672c5a0ea1))
- **tauri:** release app-v0.95.13 ([25477f2](https://github.com/iblai/os/commit/25477f2af3873ca38c524591a335d4f8c63fa5bb))
- update deps ([640d613](https://github.com/iblai/os/commit/640d613f908b469fccabc4d971a297626e39fab1))

## [0.127.0](https://github.com/iblai/os/compare/v0.126.0...v0.127.0) (2026-08-17)

### Features

- **chat:** add i18n strings for the agent task list ([45f192a](https://github.com/iblai/os/commit/45f192a3486bb822112b491fb7d3215ec5f5528e))
- **chat:** add the agent task list component ([b81a4f9](https://github.com/iblai/os/commit/b81a4f98b4ef836ea264b148a7de71471c7eeaba))
- **chat:** show the agent task list on the assistant turn ([efa12a4](https://github.com/iblai/os/commit/efa12a482591584e66fcad4608343981c79d507f))

### Bug Fixes

- **chat:** keep write_todos out of the generic tool-call card ([02ae328](https://github.com/iblai/os/commit/02ae3289e0ee84b80c4a6f0cb6a224f24fe7d34e))

### Documentation

- **e2e:** record journey 68 in the coverage ledger ([51ee80d](https://github.com/iblai/os/commit/51ee80da68ebacffca259d6359ed6c0bd5c48b38))

### Styles

- apply prettier to the generated changelog ([95575df](https://github.com/iblai/os/commit/95575df7806ebce3d83b6e56e871db3cf01264d9))

### Tests

- **e2e:** add journey 68 covering the agent task list ([1a45e99](https://github.com/iblai/os/commit/1a45e997bf253e12a979bde7774bf9aa779916c8))
- **e2e:** add write_todos mocking helpers to the chat page object ([3282289](https://github.com/iblai/os/commit/3282289cc1dad534b60bca9c471aeca9339f99e4))

## [0.126.0](https://github.com/iblai/os/compare/v0.125.2...v0.126.0) (2026-08-13)

### Features

- **llm:** map the ibl.ai model key to its brand spelling ([be167a3](https://github.com/iblai/os/commit/be167a357e909fedbe711fc0ee2c200f16812f1a))

### Bug Fixes

- **llm:** label model rows with the API display name ([2a2af60](https://github.com/iblai/os/commit/2a2af6004810ec45874fec311c500b0ee0cae045))
- **llm:** show the ibl.ai label in the nav bar and mentors table ([457bf60](https://github.com/iblai/os/commit/457bf602de7ece75ecc4d2595ee8ffa4055721fc))

### Documentation

- **e2e:** record the new LLM tab checkpoints ([5b08a3e](https://github.com/iblai/os/commit/5b08a3eae39942a7104f3f2a2738906899e114f0))

### Tests

- **e2e:** add provider-card accessors to the LLM tab page object ([9eaaeab](https://github.com/iblai/os/commit/9eaaeab91d696ae2bc0aaa503fa4438cec70f853))
- **e2e:** cover the ibl.ai logo, provider ordering and graying ([269dfca](https://github.com/iblai/os/commit/269dfca2ab91ac1f09824ad77f851c31414ed747)), closes [#2318](https://github.com/iblai/os/issues/2318)
- **e2e:** select model rows by wire key, not visible label ([e4002ec](https://github.com/iblai/os/commit/e4002ec07db4ac78dcd4caa762f958a2d776cc81))

## [0.125.2](https://github.com/iblai/os/compare/v0.125.1...v0.125.2) (2026-08-13)

### Bug Fixes

- **e2e:** restore the locator receiver dropped by the isVisibleWithin sweep ([cde2b20](https://github.com/iblai/os/commit/cde2b20d896ac5eaf735f7c43f12fe2802c0f300))
- **e2e:** scope copy-mentor heading lookup to the visible h1 ([d80046e](https://github.com/iblai/os/commit/d80046efc55c0002d3b34d749daaa655c6ff3c0b))

### Chores

- **format:** apply prettier to pre-existing drift ([0688de9](https://github.com/iblai/os/commit/0688de9fd4ec55da8470914a1c93816dde73f3e1))

### Tests

- **e2e:** add isVisibleWithin helper ([86b58d5](https://github.com/iblai/os/commit/86b58d53e7aaef160f051794e7eba453bd325b7d))
- **e2e:** expand the sidebar before opening the Create Agent flow ([34e2a8e](https://github.com/iblai/os/commit/34e2a8e8f485be9350aa84bbf2d7b421b8ddd1a0))
- **e2e:** give Edit Agent tab activation a realistic budget ([0af360a](https://github.com/iblai/os/commit/0af360a54a3f3cd97f6a4a5b445c1b91827944f7))
- **e2e:** use isVisibleWithin for conditional checks in page objects ([8ea41d0](https://github.com/iblai/os/commit/8ea41d0ff99a8b1d1771c11b914da8e80df95883))
- **e2e:** wait for the mentor URL to settle after landing ([8c42843](https://github.com/iblai/os/commit/8c428433a153ccffa9a614a278675f33651db5ea))

## [0.125.1](https://github.com/iblai/os/compare/v0.125.0...v0.125.1) (2026-08-12)

### Bug Fixes

- **csp:** allow the asset CDN origin in style/font/connect-src ([0ccd436](https://github.com/iblai/os/commit/0ccd436df76341a503b91e63cad532895339890f))

## [0.125.0](https://github.com/iblai/os/compare/v0.124.1...v0.125.0) (2026-08-12)

### Features

- **mentor:** adding feat for the skills change for / search ([c213d2b](https://github.com/iblai/os/commit/c213d2b9347c01ed70487b86d997fbe0ccfaab1b))

### Bug Fixes

- **e2e-test:** adding fix for the e2e tests ([02585a3](https://github.com/iblai/os/commit/02585a3a862d6ddae24f05a952d83536742ba75d))
- **iblai-js:** fixes for agent skills and e2e tests ([b3eb72f](https://github.com/iblai/os/commit/b3eb72f80f02007115fd3b746eaca6f472231c78))
- **mentor:** adding fix for the skill dropdown next to canvas ([d272fb9](https://github.com/iblai/os/commit/d272fb9a69df8ad2f3811cb91b909f404d670a16))
- **mentor:** adding skill dropdwon for the skill in chat ([3409134](https://github.com/iblai/os/commit/3409134a7c6651c7d7f3af47239a9bbbe62b79cf))
- **mentor:** fix for the pnpm lock ([3c69276](https://github.com/iblai/os/commit/3c692763e36ce79b25c66d0f8d73c88931f5c264))
- **mentor:** fix for the test in agent skills ([cbaafe8](https://github.com/iblai/os/commit/cbaafe8ca40dbb8ff5e97c3e344d4dd64356e51c))

## [0.124.1](https://github.com/iblai/os/compare/v0.124.0...v0.124.1) (2026-08-11)

### Bug Fixes

- **seo:** correctly-cased agent titles + server-rendered h1 ([21c132c](https://github.com/iblai/os/commit/21c132c8b8a981970cba7b2d86737fd8d0e0d7c9)), closes [#401](https://github.com/iblai/os/issues/401)

## [0.124.0](https://github.com/iblai/os/compare/v0.123.0...v0.124.0) (2026-08-11)

### Features

- **ci:** tenant-locked app builds (IBL_TENANT) with per-tenant releases ([5cccd5c](https://github.com/iblai/os/commit/5cccd5c4227b668c63bf1f54fff82a3956f625e5))

### Chores

- **ci:** remove the non-functional "Hide .app extension" DMG step ([c00406f](https://github.com/iblai/os/commit/c00406fe54e5389e435b9593892cc3bfd1326146))

## [0.123.0](https://github.com/iblai/os/compare/v0.122.3...v0.123.0) (2026-08-11)

### Features

- **deploy:** immutable, deployment-ID-namespaced static hosting (opt-in) ([ee728ec](https://github.com/iblai/os/commit/ee728ec1155d9fe9a586e3fdffe07c0409426624))

### Documentation

- **deploy:** target AWS S3 + CloudFront (assets.ibl.ai) ([eacb176](https://github.com/iblai/os/commit/eacb176d6dba02cb2af1fd08da703d863d6d3137))

### CI

- **deploy:** wire versioned S3 static publish into the SPA docker build ([6700119](https://github.com/iblai/os/commit/670011965411114f6bed7b50f78f18f8e5fd8e06))

## [0.122.3](https://github.com/iblai/os/compare/v0.122.2...v0.122.3) (2026-08-11)

### Bug Fixes

- analytics > memory sdk integration + sidebar menu item added with watcher permission filter ([573b04f](https://github.com/iblai/os/commit/573b04f3869d7c20bcdf68d1d8d92aea0d40a307))
- analytics > memory sdk integration + sidebar menu item added with watcher permission filter ([c3f05a6](https://github.com/iblai/os/commit/c3f05a6286b7fecb5432cc1422af678f94c44463))

## [0.122.2](https://github.com/iblai/os/compare/v0.122.1...v0.122.2) (2026-08-11)

### Chores

- clear `pnpm audit` packages ([fdd7553](https://github.com/iblai/os/commit/fdd7553db349b2fb149244120dd6ef3ba79430db))
- **deps:** bump iblai js sdk version ([af88083](https://github.com/iblai/os/commit/af8808360dc7f42666140888e02c134d629cc43e))
- update lock file ([571f570](https://github.com/iblai/os/commit/571f570b083c338babff632c5208eb395e8b3e2d))

## [0.122.1](https://github.com/iblai/os/compare/v0.122.0...v0.122.1) (2026-08-11)

### Bug Fixes

- **chrome-ext:** address review — validate redirect-path, keep widget allow policy ([3897178](https://github.com/iblai/os/commit/38971789bb2c22abea7320299ccc80758f1b5c19))
- **chrome-ext:** keep embed params through side-panel SSO login ([3062de4](https://github.com/iblai/os/commit/3062de4a7ca2d4ea21fb769aae855714a2005be5))
- **embed:** preserve embed params across mentor re-resolve ([ab6194d](https://github.com/iblai/os/commit/ab6194d83defb9c81965d001d8ca6798a4c8a882))

### Chores

- **coverage:** exclude sso-login-complete page from unit-coverage gate ([78bc02f](https://github.com/iblai/os/commit/78bc02f201f48628750cad4722c91a8b2ab2689c))

## [0.122.0](https://github.com/iblai/os/compare/v0.121.1...v0.122.0) (2026-08-07)

### Features

- **mentor:** adding fix for the screen tab changes ([ef9a325](https://github.com/iblai/os/commit/ef9a325060fc9233d9e7bfd2176bdcb35708919d))

### Bug Fixes

- **mentor:** RBAC for gradding and results coverage for results tab ([7806860](https://github.com/iblai/os/commit/7806860412ce14eba45e1a31dbc4a8cba38210c9))

## [0.121.1](https://github.com/iblai/os/compare/v0.121.0...v0.121.1) (2026-08-07)

### Chores

- **tauri:** release app-v0.95.12 ([3e8d7e6](https://github.com/iblai/os/commit/3e8d7e64de3e60b982f3ab2e0ae6dde9044da9e2))

### Tests

- **tauri:** add auto tauri gating on changes and tauri tests ([a41b436](https://github.com/iblai/os/commit/a41b4365351eee44a9952a6b25b2bc5f516d96a5))

## [0.121.0](https://github.com/iblai/os/compare/v0.120.0...v0.121.0) (2026-08-07)

### Features

- **extension:** side-panel auth, page context, and full-panel layout ([e5ac3de](https://github.com/iblai/os/commit/e5ac3dea4d3185619fd5b95566f567febf91858e))

### Tests

- **coverage:** exclude chrome extension panel.js from per-file coverage ([471ed46](https://github.com/iblai/os/commit/471ed4601df6a466e0d6e679fe65f357591ebd1b))

## [0.120.0](https://github.com/iblai/os/compare/v0.119.2...v0.120.0) (2026-08-07)

### Features

- **llm:** add the ibl.ai provider and provider ordering helpers ([761fe76](https://github.com/iblai/os/commit/761fe76527d827aa197d3a0447306bc221b690f6))
- **llm:** order and gray provider cards in the LLM tab ([e6db381](https://github.com/iblai/os/commit/e6db381e81afc5d057c16e63587a60ef0c0c8702))

### Bug Fixes

- **api-tab:** normalise the token list through unwrapApiTokenList ([6edabd5](https://github.com/iblai/os/commit/6edabd5178c43f38d2e3ee6dce0614022f1c0d4c))
- **deps:** bump @iblai/iblai-js 2.3.2 to 2.3.7 ([069b920](https://github.com/iblai/os/commit/069b920d5dabd4cbed08ee9e09fe466b01190ca7))
- **deps:** raise the js-yaml floor past CVE-2026-59870 ([b160675](https://github.com/iblai/os/commit/b160675dd4da7c050ac01ec323671eff1f554f0b))

### Refactors

- **chat:** follow the SDK rename of useGhostOs to useCuaDriver ([fa0c403](https://github.com/iblai/os/commit/fa0c403791b0e15fbea0849d6205dd94f9766f6f))

### Chores

- **format:** apply prettier to files it had drifted on ([7b19db8](https://github.com/iblai/os/commit/7b19db828053834640c45faa06b8278b3b98d5f2))

### Styles

- **llm:** match model rows to the provider grid inactive state ([2cd4d88](https://github.com/iblai/os/commit/2cd4d887c221921b207c803e73cd82f4d3210607))

## [0.119.2](https://github.com/iblai/os/compare/v0.119.1...v0.119.2) (2026-08-07)

### Bug Fixes

- **tauri-bump:** keep README download links rename-safe ([7b97ac0](https://github.com/iblai/os/commit/7b97ac050274b67364264df780034ee02d673d21)), closes [#408](https://github.com/iblai/os/issues/408)

## [0.119.1](https://github.com/iblai/os/compare/v0.119.0...v0.119.1) (2026-08-07)

### Documentation

- **readme:** fix download buttons to app-v0.95.11 (ibl.ai\_ assets) ([959f305](https://github.com/iblai/os/commit/959f3050f797c19927675b14f8ae9408c01ead0d))

## [0.119.0](https://github.com/iblai/os/compare/v0.118.0...v0.119.0) (2026-08-07)

### Features

- **chat:** give fenced code blocks a language + copy header bar ([6e9e709](https://github.com/iblai/os/commit/6e9e709de53e1c930181fe2a8ff570f6e91923f2)), closes [#ccc](https://github.com/iblai/os/issues/ccc)
- **chat:** let CopyButtonIcon render an optional text label ([b8be247](https://github.com/iblai/os/commit/b8be2474407b32b895abc50f4129452f530f1ca3))

### Bug Fixes

- **chat:** raise tool-call text contrast to meet WCAG AA ([a03acc7](https://github.com/iblai/os/commit/a03acc7b40cd9872848a9ebc02359366603d4031))
- **e2e:** match the tool-call panel's new border colour ([db12dae](https://github.com/iblai/os/commit/db12dae9230470c6844f0c1ec20d6489fe5aa671))

### Styles

- apply prettier formatting to CHANGELOG ([2272b55](https://github.com/iblai/os/commit/2272b55a176ead93945b0258655cd328b174b586))
- **chat:** even out the gap above the first collapsible item ([0c5dea5](https://github.com/iblai/os/commit/0c5dea54f1385548e266c5aa0b549156774b688e))

## [0.118.0](https://github.com/iblai/os/compare/v0.117.0...v0.118.0) (2026-08-07)

### Features

- add screen capture support for cowork ([b9c7396](https://github.com/iblai/os/commit/b9c739641a27ddbb58aab3ae39ebe1881bb97f37))
- new cowork implementation ([dd278dd](https://github.com/iblai/os/commit/dd278dd0ae0a719d0c6294b2cb2a3d2189c39ace))

### Bug Fixes

- avoid blocking the UI with cua driver setup ([789b853](https://github.com/iblai/os/commit/789b853af5e908e583e4a82f75b6879164bda3ac))
- exclude the non AX tools in cowork. ([2e346df](https://github.com/iblai/os/commit/2e346df8b7b0c8d0424ae169483b7bc80ae195fb))
- fix lint error ([afb73be](https://github.com/iblai/os/commit/afb73bedd34d7240780e0759527d9cde13423469))
- fix window state getter ([8b02834](https://github.com/iblai/os/commit/8b0283436653559a2f8b6dce433fed92a93bc9ba))
- restore get_window_state tool ([d8dea06](https://github.com/iblai/os/commit/d8dea061547a95a2f4d878212a0cdd886643a4b0))
- restore screen capture tools ([1095b32](https://github.com/iblai/os/commit/1095b32bf4ee800cf61ba121903b548e936bd562))
- sanitize tool calls ([acb4b00](https://github.com/iblai/os/commit/acb4b002fb707a0443552b01c60d24a5357cc86c))

### Chores

- bump iblai-js version ([8cf997d](https://github.com/iblai/os/commit/8cf997dbd9eb9dc968802531c59d8b39e68c2733))
- revert to main branch version ([73d88c6](https://github.com/iblai/os/commit/73d88c6441bc6c8d5e455fe0ac48866d9f2a9cf3))
- **tauri:** release app-v0.95.11 ([9fdf95b](https://github.com/iblai/os/commit/9fdf95bf63900715dd0d3d5e8faf1cb5a7051dbf))
- update pnpm lock ([34f55fa](https://github.com/iblai/os/commit/34f55facc8067b2a50bcb77f9609dca25dc146c0))

## [0.117.0](https://github.com/iblai/os/compare/v0.116.0...v0.117.0) (2026-08-06)

### Features

- **csp:** make partner CSP hosts configurable via CSP_PARTNER_HOSTS ([bf1b453](https://github.com/iblai/os/commit/bf1b453011ca0f4934ed61785a1490144f863c2c))

### Bug Fixes

- **csp:** allow wss:// partner origins in connect-src ([a058872](https://github.com/iblai/os/commit/a058872b22e4a2e237fd3351a0075f3b1c736d00))

## [0.116.0](https://github.com/iblai/os/compare/v0.115.0...v0.116.0) (2026-08-06)

### Features

- **mentor:** adding grading tab for agent settings ([7bb0a79](https://github.com/iblai/os/commit/7bb0a79438c4270311d4964514298a063b64f1d5))

### Bug Fixes

- **mentor:** adding missing translations for static labels ([f24ba1d](https://github.com/iblai/os/commit/f24ba1d43df32eaa805bb7fead7756833a9c73e2))
- **mentor:** adding pnpm updates ([735c8f2](https://github.com/iblai/os/commit/735c8f2e4052d1e862f7ef75554dcab965317581))
- **mentor:** change of position for grading and better test coverage ([0b87cd7](https://github.com/iblai/os/commit/0b87cd7a212823d21df8d017172a0bc986e3a88c))

### CI

- adopt iblai/pr-e2e-action@v1 for the e2e job ([803133f](https://github.com/iblai/os/commit/803133f346e87e9862fced77aa467bd49879a1ca))

## [0.115.0](https://github.com/iblai/os/compare/v0.114.2...v0.115.0) (2026-08-06)

### Features

- **csp:** allow \*.syr.edu as a partner host (connect-src, frame-src) ([ee7d1c6](https://github.com/iblai/os/commit/ee7d1c6fabc3cbcf3fc51b6e308b27579799da01))

## [0.114.2](https://github.com/iblai/os/compare/v0.114.1...v0.114.2) (2026-08-06)

### Bug Fixes

- **chat:** copy to clipboard when an embedder withholds the permission ([334bd3b](https://github.com/iblai/os/commit/334bd3bbc2b8b16aaab98a4343cedf71c1316e40))

## [0.114.1](https://github.com/iblai/os/compare/v0.114.0...v0.114.1) (2026-08-06)

### Bug Fixes

- **workflows:** stop auto-save refetch from discarding an inline rename ([2ccd697](https://github.com/iblai/os/commit/2ccd697ab3481c382b71a1a44ac98ea28b45d29c))

### Chores

- **deps:** raise override floors to clear open Dependabot alerts ([53c2d5f](https://github.com/iblai/os/commit/53c2d5f25244e67c0a29640d578c151e2b94e77b)), closes [#368](https://github.com/iblai/os/issues/368)

### Tests

- **workflows:** cover the rename-vs-refetch race in the workflow editor ([c1015b2](https://github.com/iblai/os/commit/c1015b254186156efc70cf30622ebbac0abe6da4))

### CI

- adopt iblai/pr-e2e-action@v1 for the e2e job ([c777df4](https://github.com/iblai/os/commit/c777df41ef2a0e5ea84c44df1ce15177b31107df))

## [0.114.0](https://github.com/iblai/os/compare/v0.113.1...v0.114.0) (2026-08-05)

### Features

- **ci:** pass PR_E2E_LABEL_TOKEN so /retest can actually trigger a run ([b3ea7f3](https://github.com/iblai/os/commit/b3ea7f31a9579cd0a4f56ce21ae54b6ed9a20812))

## [0.113.1](https://github.com/iblai/os/compare/v0.113.0...v0.113.1) (2026-08-05)

### Bug Fixes

- **ci:** pr-e2e commands need pull-requests: write to reply ([bf3417c](https://github.com/iblai/os/commit/bf3417c87b6511f6ba3aa395c5aadfec1ba4e6b8))

## [0.113.0](https://github.com/iblai/os/compare/v0.112.1...v0.113.0) (2026-08-05)

### Features

- **ci:** slash commands for PR e2e — /retest, /status, /report, /cancel ([b7dbbf3](https://github.com/iblai/os/commit/b7dbbf384869722a28d4b0c7ee5ddc90ed3c1781))

## [0.112.1](https://github.com/iblai/os/compare/v0.112.0...v0.112.1) (2026-08-05)

### Bug Fixes

- **canvas:** preserve code fence newlines and bodies in canvas rendering ([dfc7ce1](https://github.com/iblai/os/commit/dfc7ce1359138bf049507fc713e62e2ee34234aa)), closes [#2109](https://github.com/iblai/os/issues/2109)
- **chat:** harden LaTeX preprocessing against LLM-emitted edge cases ([e913907](https://github.com/iblai/os/commit/e913907c8575c30a5083d51ca250a3a1cfbb3db0)), closes [#2109](https://github.com/iblai/os/issues/2109)
- **chat:** nest 2-space indented sublists and tighten nested list margins ([1e2f163](https://github.com/iblai/os/commit/1e2f16304ddf6a1addd575c5eb8ca6660278796c)), closes [#2109](https://github.com/iblai/os/issues/2109)
- **chat:** scope the default system prompt's LaTeX to math only ([751971e](https://github.com/iblai/os/commit/751971e43e71de6c276731889c9fd879ca28770c)), closes [#2109](https://github.com/iblai/os/issues/2109) [#2109](https://github.com/iblai/os/issues/2109)
- **chat:** unwrap display-math wrappers around list environments ([54cb609](https://github.com/iblai/os/commit/54cb6092de7dc4a127b6a377fe8f3b282d855983)), closes [#2109](https://github.com/iblai/os/issues/2109)
- **deps:** repair coverage tooling broken by brace-expansion override ([ce48e28](https://github.com/iblai/os/commit/ce48e2850469815055978cba645e80fcace001cd))
- **security:** raise floors for four high-severity advisories ([8b5b649](https://github.com/iblai/os/commit/8b5b649b8af16b6b543a9aa3f03a88fe699f8af0))

### Tests

- **chat:** cover math-costume LaTeX fixes at the component level ([316ecb7](https://github.com/iblai/os/commit/316ecb73b89dbec9e57f09b9f681f6f0918f5396)), closes [#2109](https://github.com/iblai/os/issues/2109)
- **e2e:** wait for mentor settings before asserting embed logo gating ([d8c5ffd](https://github.com/iblai/os/commit/d8c5ffdabd30724a5247dc05ec51a792e4c3e7a9))

## [0.112.0](https://github.com/iblai/os/compare/v0.111.8...v0.112.0) (2026-08-05)

### Features

- **pr-e2e:** call iblai/pr-e2e-action@v1 instead of an in-repo copy ([4cc340f](https://github.com/iblai/os/commit/4cc340f886c9747d838228fd1d6de6f066138fc9))

### Bug Fixes

- **pr-e2e:** keep cancellation cleanup as a job step ([59e00de](https://github.com/iblai/os/commit/59e00de60b6ef8eee693af063fba5bc2c531fcee)), closes [os#394](https://github.com/iblai/os/issues/394)

## [0.111.8](https://github.com/iblai/os/compare/v0.111.7...v0.111.8) (2026-08-04)

### Bug Fixes

- **pr-e2e:** never infer which runner executes the dispatched run ([9dcc8e6](https://github.com/iblai/os/commit/9dcc8e66e3dd12c601a069722e65dd135db89497)), closes [os#407](https://github.com/iblai/os/issues/407) [os#407](https://github.com/iblai/os/issues/407)

## [0.111.7](https://github.com/iblai/os/compare/v0.111.6...v0.111.7) (2026-08-04)

### Bug Fixes

- avoid blocking the app with opencode extraction ([0c9696a](https://github.com/iblai/os/commit/0c9696afb6b354a088e75e2a31cc9224c681455d))

### Chores

- **tauri:** release app-v0.95.10 ([eeab9a2](https://github.com/iblai/os/commit/eeab9a24fa250cafb4c1c2d85b75e95ff0e0016a))

## [0.111.6](https://github.com/iblai/os/compare/v0.111.5...v0.111.6) (2026-08-04)

### Bug Fixes

- **e2e:** match Screen Share heading on its post-2.2.10 label ([e23abd9](https://github.com/iblai/os/commit/e23abd903443e6f84f4c6411268246f1b5ef82cf))
- **security:** raise floors for four high-severity advisories ([3c02a62](https://github.com/iblai/os/commit/3c02a6231a6b6a93b79e4c246530959e988cb94b))

### Chores

- **deps:** bump @iblai/iblai-js to 2.3.2 ([32b703a](https://github.com/iblai/os/commit/32b703acfeb71245dc31e1fdb093c256821d2826))

### Documentation

- **e2e:** record category combobox coverage ([1be520d](https://github.com/iblai/os/commit/1be520df68e1b5390880ea49a4a332e55517d405))

### Tests

- **e2e:** assert reasoning/tool-call order in the DOM, not by pixel ([753c7a3](https://github.com/iblai/os/commit/753c7a3bf05cd471703f0bb84bdd7f76eacca83b))
- **e2e:** cover the Edit Agent category combobox ([e57a497](https://github.com/iblai/os/commit/e57a497a09fd0c97b7d523eb7ba6faa6ae6f6856))
- **e2e:** make EditMentorPage.open() tolerate an already-open dialog ([7f81930](https://github.com/iblai/os/commit/7f81930de63450ad52bc32a4b80353fee26c58dc))
- **e2e:** match Recent chat rows by session id, not sent text ([d34f14e](https://github.com/iblai/os/commit/d34f14e7f905f9414d28d51e6e173de18bf49fc3))

## [0.111.5](https://github.com/iblai/os/compare/v0.111.4...v0.111.5) (2026-08-04)

### Bug Fixes

- **pr-e2e:** a run that tested nothing must not erase a run that did ([25e4f75](https://github.com/iblai/os/commit/25e4f751791c3fefd53cd64d0dfbc0a56d1fb01e)), closes [os#405](https://github.com/iblai/os/issues/405) [os#405](https://github.com/iblai/os/issues/405) [#405](https://github.com/iblai/os/issues/405)
- **pr-e2e:** never lose a report — fix the dispatch live-lock and the summary ([da56673](https://github.com/iblai/os/commit/da56673561c34d8bb558b765555f9bf844806b76)), closes [os#405](https://github.com/iblai/os/issues/405) [os#405](https://github.com/iblai/os/issues/405) [iblai/iblai-deploy-ops#26](https://github.com/iblai/iblai-deploy-ops/issues/26)

## [0.111.4](https://github.com/iblai/os/compare/v0.111.3...v0.111.4) (2026-08-04)

### Chores

- **tauri:** release app-v0.95.9 ([15d8012](https://github.com/iblai/os/commit/15d8012b78533eedc62df5d167084c08a3b22f65))

## [0.111.3](https://github.com/iblai/os/compare/v0.111.2...v0.111.3) (2026-08-04)

### Chores

- **tauri:** release app-v0.95.8 ([e6e6a7f](https://github.com/iblai/os/commit/e6e6a7f284215c22ff9b27da76bb95f9619e36e1))

### Documentation

- **readme:** point macOS/Windows download buttons at app-v0.95.8 ([4824550](https://github.com/iblai/os/commit/482455029e1d1dd000482699034263e7309d1a3f))

## [0.111.2](https://github.com/iblai/os/compare/v0.111.1...v0.111.2) (2026-08-04)

### Chores

- **macos:** rename app ibl.ai -> iblai and drop obsolete DMG step ([599f189](https://github.com/iblai/os/commit/599f18939e767ea5cadefd69abed5630ce67ff9a))

## [0.111.1](https://github.com/iblai/os/compare/v0.111.0...v0.111.1) (2026-08-04)

### Bug Fixes

- **ci:** import Developer ID cert so DMG re-master can re-sign ([4dc3ce8](https://github.com/iblai/os/commit/4dc3ce82caf4b86939598c0a1a6e033212141cd8))

## [0.111.0](https://github.com/iblai/os/compare/v0.110.1...v0.111.0) (2026-08-03)

### Features

- ACP integration ([cbe8d31](https://github.com/iblai/os/commit/cbe8d31b6c47804028fcd8ded58ac8109afb40db))
- add ACP implementation ([0bf6639](https://github.com/iblai/os/commit/0bf6639bd7fe52948557cdb544bd8dac3b0583d3))
- add in-chat computer use toggle ([cbb6f98](https://github.com/iblai/os/commit/cbb6f98b9d39d0478c5da564c7012959d3738865))
- Computer Use no longer requires a local model ([bfe6dd3](https://github.com/iblai/os/commit/bfe6dd37828c741696b6a895aa56caea99a299b8))
- cowork mcp updates ([5e7b97b](https://github.com/iblai/os/commit/5e7b97bf1f71f68378964840152b650071fdbfe9))
- enable remote AI chat + MCP tools for computer use ([796088d](https://github.com/iblai/os/commit/796088dac57913ce45e59c857308dded904c43dc))
- improve local model handling ([9304e57](https://github.com/iblai/os/commit/9304e57f0bbf9bf975d5f12de56436ba9471c108))
- **mentor:** on-device models in the LLM picker — canonical provider names/icons, available-first ordering, and accurate install status ([a77df3c](https://github.com/iblai/os/commit/a77df3c366ee920841c393a1448853c5f951ca52))
- merge in acp support ([27fc2c9](https://github.com/iblai/os/commit/27fc2c92640ac4daec97f29624fbd17a8c0152ff))
- move local llms to llm tab ([70712e8](https://github.com/iblai/os/commit/70712e87c98ac7781199a8fbe9945f10844d2b16))
- parallel opencode acp for code mode ([7ed5963](https://github.com/iblai/os/commit/7ed59631f463693f67aee3046136786e53a2e836))

### Bug Fixes

- update tests ([cc09d02](https://github.com/iblai/os/commit/cc09d02dbf08718d59e7e5d188040ec0066e022b))

### Chores

- add translations ([2d5e67d](https://github.com/iblai/os/commit/2d5e67d97a8d838e9443a80fdaa7f52193562280))
- bump @iblai/iblai-js to 1.22.5-computer-use-1.12 ([d9d3e89](https://github.com/iblai/os/commit/d9d3e8996fd954ac4701f7367de0b9f8719cc4ee))
- clear `pnpm audit` pacakges ([33e337c](https://github.com/iblai/os/commit/33e337c295e044a840b77df27c736604c9a474a8))
- exclude tauri e2e tests in unit tests ([791df32](https://github.com/iblai/os/commit/791df32c6b8cec3e4034bff6188877b5ced8d9d4))
- fix deps ([a3fcee5](https://github.com/iblai/os/commit/a3fcee506639a106491f8bdc7ef4a3d67461262f))
- fix deps ([a6e4fdf](https://github.com/iblai/os/commit/a6e4fdff34fbd7dfead0565b42376407fb9942d1))
- fix deps ([7a4a318](https://github.com/iblai/os/commit/7a4a3183e75c4806631f5be87c56e5d8a70817f4))
- fix deps ([6a0c9f1](https://github.com/iblai/os/commit/6a0c9f16aac7cbfef7ff42875a9e8c905ac64744))
- **tauri:** release app-v0.95.7 ([66a9d97](https://github.com/iblai/os/commit/66a9d973fc95ed1403516e64ab6b67e31a979c18))
- update comment for allowing iblai packages ([92c0192](https://github.com/iblai/os/commit/92c0192e1bfc4de3dcef14c28c54199ad103e690))
- update iblai-js version ([b60c4d6](https://github.com/iblai/os/commit/b60c4d68d610c7fe16578e346719ce7a6282c0a2))
- update lock files ([e6bcf1b](https://github.com/iblai/os/commit/e6bcf1b7c57c4ed32dbaed724a5de4564ebb57da))
- update lockfile ([be6422f](https://github.com/iblai/os/commit/be6422f33449e76c02d60de3539d3675a7ef6663))
- update pnpm lock ([9bf0133](https://github.com/iblai/os/commit/9bf013343a1d3c8bf2cacbc972d7608f2f8e25d2))

### Tests

- add tests to reach 95% coverage ([a0241fe](https://github.com/iblai/os/commit/a0241fe313169eaedfc1631973ac6940302de216))

## [0.110.1](https://github.com/iblai/os/compare/v0.110.0...v0.110.1) (2026-08-03)

### Bug Fixes

- **csp:** allow S3 presigned media hosts in connect-src ([a5f0bbc](https://github.com/iblai/os/commit/a5f0bbceb6b48691bad95b2b5acecdcbcbcb0915))

## [0.110.0](https://github.com/iblai/os/compare/v0.109.0...v0.110.0) (2026-07-31)

### Features

- **sidebar:** call it Recents, group Search with it, mark pins on the row ([62830cf](https://github.com/iblai/os/commit/62830cfc4bdddfd6f44818bd5a2ec7c1c2ad8156))
- **voice:** add useLiveKitTranscription hook ([b6827c1](https://github.com/iblai/os/commit/b6827c1a6c759bdd91cd334ece13ab1fd1b5ebfc))
- **voice:** put captions behind a toggle, off by default ([21b63ad](https://github.com/iblai/os/commit/21b63ade91e972429af17a94ce98a1a0bec1a9ef))
- **voice:** rebuild the call as a card around the mentor ([86f7623](https://github.com/iblai/os/commit/86f7623076e937b42a5994f596b09e27585ef473))

### Bug Fixes

- **chat:** refetch session history when a voice call ends ([f48b902](https://github.com/iblai/os/commit/f48b9021771e9d231fdf4c1c77e2495287c5d0ed))
- **ci:** harden PR e2e gate + correct brace-expansion override comment ([0e8b39e](https://github.com/iblai/os/commit/0e8b39ec1d439b883e74c23fa405a16b3b8030e0))
- **voice:** close the gap between the two caption lines ([d9abeb9](https://github.com/iblai/os/commit/d9abeb9ab0eb262d0d7e1589084d6c1dfd8c927c))
- **voice:** separate mic and mentor audio, show speaker state and transcript ([7430a56](https://github.com/iblai/os/commit/7430a56f17f5b508325982d3583b55d3d077ac09))
- **voice:** stop long captions widening the call dialog ([131e264](https://github.com/iblai/os/commit/131e264c4b64d0e2000c4b6cb168d46d6cbf9a20))

### Chores

- **i18n:** add voice call status and transcript strings ([7e2c885](https://github.com/iblai/os/commit/7e2c8851b717aa77588187daa64892bf39ab54b9))

### Styles

- apply prettier formatting to CHANGELOG ([66186e7](https://github.com/iblai/os/commit/66186e70253cde54f41a82d747aeabd6d1029d35))
- **sidebar:** line the row pin/menu slot up with the section chevrons ([9d453b6](https://github.com/iblai/os/commit/9d453b694f31dbbc3ad9753f18fc0623660191cf))
- **voice:** keep the call indicator in a single blue family ([74f431f](https://github.com/iblai/os/commit/74f431f626fb984c6680607f9821a14ace650a20))

### Tests

- **e2e:** give the ?prompt= journey its own mentor ([9f4aaf9](https://github.com/iblai/os/commit/9f4aaf9e097d5a86d1da7695650c68123d20fb47))

## [0.109.0](https://github.com/iblai/os/compare/v0.108.12...v0.109.0) (2026-07-31)

### Features

- **web-containers:** adding human support ([8791e74](https://github.com/iblai/os/commit/8791e742ecbceb832e9bd08e82fa5e9fadce34ad))
- **web-containers:** adding human support tab ([1a7124d](https://github.com/iblai/os/commit/1a7124d3d4b83d627292a0f11cbafe9c0dd223eb))

### Bug Fixes

- **mentor:** fixing merge conflicts changes and test updates ([9a42ac3](https://github.com/iblai/os/commit/9a42ac385df6f4de4a57b639f4a5a902db679b1a))

### CI

- adopt the current PR-e2e caller on this branch ([f216d97](https://github.com/iblai/os/commit/f216d978f87919c0044d95c53fd84a336f856b56))

## [0.108.12](https://github.com/iblai/os/compare/v0.108.11...v0.108.12) (2026-07-31)

### Chores

- **deps:** bump @iblai/iblai-js to 2.2.7 ([462b98f](https://github.com/iblai/os/commit/462b98fa48202ea7dd1e778382815523037014db))

## [0.108.11](https://github.com/iblai/os/compare/v0.108.10...v0.108.11) (2026-07-30)

### Bug Fixes

- **pr-e2e:** make the eviction retry reachable and kill orphaned central runs ([8594bb2](https://github.com/iblai/os/commit/8594bb23084b554ad4b5ef63e0ceb80bee39c22b)), closes [os#367](https://github.com/iblai/os/issues/367) [os#394](https://github.com/iblai/os/issues/394)

## [0.108.10](https://github.com/iblai/os/compare/v0.108.9...v0.108.10) (2026-07-30)

### Bug Fixes

- **ci:** queue time must not count against the execution timeout ([e79488c](https://github.com/iblai/os/commit/e79488c2e5dd93187da2114b839f0608fdb75a6a)), closes [os#367](https://github.com/iblai/os/issues/367)

## [0.108.9](https://github.com/iblai/os/compare/v0.108.8...v0.108.9) (2026-07-30)

### Bug Fixes

- **iframe:** dispatch EDX metadata via chatActions.setMetadata ([0dbaac0](https://github.com/iblai/os/commit/0dbaac04c3562b9e21385ed9b9c6a629a1eec022))
- **test:** drop spurious 3rd it.each arg in scrollbar-gutter test ([54fe443](https://github.com/iblai/os/commit/54fe443b5b484d901a318164c6f603fe435019fd)), closes [#2260](https://github.com/iblai/os/issues/2260)
- **welcome-chat:** match the default welcome message to the chat input width ([05d53d5](https://github.com/iblai/os/commit/05d53d5abc4230af8c627e57ee29dece42ea9825))

### Tests

- **chat:** close the remaining [#2260](https://github.com/iblai/os/issues/2260) coverage gaps ([08d838b](https://github.com/iblai/os/commit/08d838b2d1fc2ea5faee61463a1ce5bd6f0e12c9))

### CI

- adopt the current PR-e2e caller on this branch ([f7ff4e5](https://github.com/iblai/os/commit/f7ff4e55c2979c3cfe7b3c5a0a29d9f045e296f1))

## [0.108.8](https://github.com/iblai/os/compare/v0.108.7...v0.108.8) (2026-07-30)

### Bug Fixes

- **ci:** cancel the dispatched run when the caller is cancelled ([dbc4259](https://github.com/iblai/os/commit/dbc425961e79fcc730a5b4ceb21a82350703be69)), closes [os#394](https://github.com/iblai/os/issues/394)

## [0.108.7](https://github.com/iblai/os/compare/v0.108.6...v0.108.7) (2026-07-30)

### Bug Fixes

- **ci:** make the e2e queue survive three concurrent PRs ([4f27b31](https://github.com/iblai/os/commit/4f27b31c614dc4144198f3c64ef4fbaf582882f5)), closes [os#390](https://github.com/iblai/os/issues/390) [#394](https://github.com/iblai/os/issues/394) [#390](https://github.com/iblai/os/issues/390) [#367](https://github.com/iblai/os/issues/367)
- **ci:** stagger the dispatch so N waiters do not collide ([aef9cc3](https://github.com/iblai/os/commit/aef9cc3d063402622ce1cc0595b887769046c881))

## [0.108.6](https://github.com/iblai/os/compare/v0.108.5...v0.108.6) (2026-07-30)

### Bug Fixes

- **ci:** push PR images to ECR instead of OCIR ([a149ca7](https://github.com/iblai/os/commit/a149ca7b8a2dbae76cc14968b1193b5bbe47dc5c))

## [0.108.5](https://github.com/iblai/os/compare/v0.108.4...v0.108.5) (2026-07-30)

### Bug Fixes

- **ci:** hide .app suffix in macOS DMG Finder label ([0e21ade](https://github.com/iblai/os/commit/0e21adeb716b9b6c8e07fdcc6de3a378b8881590))
- **deps:** keep brace-expansion patched at 5.0.8, bump coverage minimatch to v10 ([ba189b3](https://github.com/iblai/os/commit/ba189b34f479e68b8c2aaef3716e0a9f9ce14b2b))
- **deps:** scope brace-expansion override per minimatch major ([604c845](https://github.com/iblai/os/commit/604c8452065a3ef53cc942f9fde4d805fd721176))
- **iframe:** read DOCUMENTFILTER and EDX payloads from event.data ([215f180](https://github.com/iblai/os/commit/215f18045c60d3bf289ed6b9c1e94c8399cbf107))
- **iframe:** read ENABLE_GRADING boolean from event.data ([b249316](https://github.com/iblai/os/commit/b249316609a7ac95062af87d63ed554ed56e9e44))

## [0.108.4](https://github.com/iblai/os/compare/v0.108.3...v0.108.4) (2026-07-29)

### Bug Fixes

- **ci:** a skipped e2e is not a failure ([1273923](https://github.com/iblai/os/commit/12739234cd58fd7a2c6bf84b9dbe90188c4b6330))
- **ci:** queue guard must tell an offline runner from a busy one ([271c105](https://github.com/iblai/os/commit/271c1055734be2b6d1cb93f0eb520d776ace0e03)), closes [os#390](https://github.com/iblai/os/issues/390)

## [0.108.3](https://github.com/iblai/os/compare/v0.108.2...v0.108.3) (2026-07-29)

### Bug Fixes

- **ci:** run the e2e gate on a hosted runner ([5458cef](https://github.com/iblai/os/commit/5458ceff61b8fcf90fb47e8cc81c387e69372b79))

## [0.108.2](https://github.com/iblai/os/compare/v0.108.1...v0.108.2) (2026-07-29)

### Bug Fixes

- **ci:** pin PR e2e to stg1 and fail fast when the runner is offline ([c1b7fa6](https://github.com/iblai/os/commit/c1b7fa6e8dd4dfea3128d1f1030e1a7b50d9cf2f)), closes [os#361](https://github.com/iblai/os/issues/361)

## [0.108.1](https://github.com/iblai/os/compare/v0.108.0...v0.108.1) (2026-07-29)

### Bug Fixes

- remove double 'MENTOR:ENABLE_GRADING' in handlers ([c7e36ef](https://github.com/iblai/os/commit/c7e36efadc2787935dbb5c2929eb7afad6b32e05))

## [0.108.0](https://github.com/iblai/os/compare/v0.107.0...v0.108.0) (2026-07-29)

### Features

- **security:** enforce CSP by default (report-only in dev) ([f5a08c7](https://github.com/iblai/os/commit/f5a08c77e95c2ad02acb850ae79fa939406e6d29))

### Bug Fixes

- **security:** allow _.iblai.org / _.iblai.tech in the enforced CSP ([8eb0173](https://github.com/iblai/os/commit/8eb0173e9111353a4ea91d0a558fc6ceb3322a22))
- **security:** decouple CSP enforce decision from NODE_ENV ([16427cd](https://github.com/iblai/os/commit/16427cdf506d558a91b4897c805ff9ef543837dd))

### Chores

- **ci:** remove Claude from GitHub Actions; require local pre-push review ([9b7fab4](https://github.com/iblai/os/commit/9b7fab47ae4dd31c61cc64e8d6d3e3208dc672b4))

### CI

- adopt the central PR e2e pipeline on this branch ([d27f234](https://github.com/iblai/os/commit/d27f234b9128669fe18e582e2e51730cd9cbd14d)), closes [os#380](https://github.com/iblai/os/issues/380) [#372](https://github.com/iblai/os/issues/372)

## [0.107.0](https://github.com/iblai/os/compare/v0.106.1...v0.107.0) (2026-07-29)

### Features

- **logo:** use ibl.ai logo as header fallback ([5fd0ff4](https://github.com/iblai/os/commit/5fd0ff49f848dfee2d00ee5b6ccba45a5c8a7562))

## [0.106.1](https://github.com/iblai/os/compare/v0.106.0...v0.106.1) (2026-07-29)

### Bug Fixes

- **advanced-chat:** scroll and top-align the advanced welcome message ([96969e4](https://github.com/iblai/os/commit/96969e4c14f6240f0bf8a6beeef4a377996a5008))
- **chat:** give the welcome screen a reachable scroll container ([b9b5ada](https://github.com/iblai/os/commit/b9b5adab300ee31a1e24129aab0aea1feca792e0))
- **edit-mentor:** stop doubling the space in a copied agent's name ([cf51e72](https://github.com/iblai/os/commit/cf51e722d0abc38d66264645192b95ce32d42a44))
- **welcome-chat:** reach the top of a long embed welcome message ([44c85dc](https://github.com/iblai/os/commit/44c85dc6a28edf43156aee9948493a333722dc5b))

### Chores

- **format:** apply prettier to CHANGELOG ([ea806d2](https://github.com/iblai/os/commit/ea806d2c38cf1fb250c95ead76dc8dfbed81cdfc))

### Tests

- **chat:** cover long welcome message scrolling and input alignment ([951814a](https://github.com/iblai/os/commit/951814a41f360b75a38d0bcc5768c2c6e1d9cefe))
- **e2e:** match the SDK's stateful aria-label on the enhanced-RAG switch ([0d0351a](https://github.com/iblai/os/commit/0d0351a5aab95e6d76ebbdd3728fadf80efce4db))

### CI

- adopt the central PR e2e pipeline on this branch ([481f70d](https://github.com/iblai/os/commit/481f70d7f10a9abd699378105e475757f40e9045)), closes [os#380](https://github.com/iblai/os/issues/380) [#377](https://github.com/iblai/os/issues/377)

## [0.106.0](https://github.com/iblai/os/compare/v0.105.1...v0.106.0) (2026-07-29)

### Features

- **ci:** use stg2 as overflow when stg1 is busy ([85a2df1](https://github.com/iblai/os/commit/85a2df1a8300f125339dd150bde3716ab67ebf5f))

## [0.105.1](https://github.com/iblai/os/compare/v0.105.0...v0.105.1) (2026-07-29)

### Bug Fixes

- **ci:** run-name claimed 4 browsers when only chrome runs ([1fa58a9](https://github.com/iblai/os/commit/1fa58a9b99fe4c905d892b25cdefb1d739535294))

## [0.105.0](https://github.com/iblai/os/compare/v0.104.1...v0.105.0) (2026-07-29)

### Features

- **pr-e2e:** stream progress + publish the report link on the PR ([46df649](https://github.com/iblai/os/commit/46df649b55b2d2a3cdbd1856f66589a7d12b4156))

### Bug Fixes

- **pr-e2e:** pass merge_sha so the suite and app image share one commit ([ff522d2](https://github.com/iblai/os/commit/ff522d2db168a9b99d80c55f674bec5ef9d3f7e6))

### CI

- **e2e:** run PR e2e on the central pipeline instead of OCI container instances ([13f11eb](https://github.com/iblai/os/commit/13f11ebb8f5f1221a23183c2d675a3e8365db07d))

## [0.104.1](https://github.com/iblai/os/compare/v0.104.0...v0.104.1) (2026-07-28)

### Bug Fixes

- **tauri:** marshal event emits to main thread to end IPC deadlock freeze ([011d170](https://github.com/iblai/os/commit/011d1707cd568ee56ff988cff68d8597050c54a2))

### Chores

- **tauri:** release app-v0.95.6 ([79a02b1](https://github.com/iblai/os/commit/79a02b1c6b918a3b6137d9a9fbe56490b6550a9b))

## [0.104.0](https://github.com/iblai/os/compare/v0.103.2...v0.104.0) (2026-07-28)

### Features

- **iframe:** handle MENTOR:ENABLE_GRADING message from parent ([1b78d94](https://github.com/iblai/os/commit/1b78d94a1f7eab7dbdf774441f63528343c7ece8))

## [0.103.2](https://github.com/iblai/os/compare/v0.103.1...v0.103.2) (2026-07-27)

### Refactors

- **edit-mentor:** delete the in-repo settings-tab monolith ([fb77069](https://github.com/iblai/os/commit/fb77069b870f874459cdaf9eb8fa6d2241646736))
- **edit-mentor:** source the settings tab from the SDK AgentSettingsTab ([97b1ed9](https://github.com/iblai/os/commit/97b1ed9f0736ede7936bc6ed3d2a265a1f7a711a))

### Chores

- **deps:** bump @iblai/iblai-js to 1.27.1 ([089688c](https://github.com/iblai/os/commit/089688c4d153491425651b0e702c92a8a18f11d6))
- **deps:** raise postcss and brace-expansion overrides past new advisories ([f92a8bd](https://github.com/iblai/os/commit/f92a8bdd940b012024b3e3a050eb8e9ca5be2eed))

## [0.103.1](https://github.com/iblai/os/compare/v0.103.0...v0.103.1) (2026-07-27)

### Bug Fixes

- **nav-bar:** route New Chat home when off a chat route ([8460ceb](https://github.com/iblai/os/commit/8460ceb60c2a5184f934e3fcabab153c07f5c6c7))
- **nav-bar:** stop treating /analytics as a prompt-gallery route ([c1dec57](https://github.com/iblai/os/commit/c1dec57c808f7480bc9ef83ee0f0ff657df77a2e))

### Documentation

- **e2e:** record journey 65 coverage ([8ad76ef](https://github.com/iblai/os/commit/8ad76ef829142adac5511a3792c6681bd8d10597))

### Tests

- **e2e:** add journey 65 analytics navbar parity ([31361b0](https://github.com/iblai/os/commit/31361b069076dcb79768b4d9e7dec8f6e84f3097))
- **nav-bar:** cover analytics route parity and New Chat routing ([b672bd4](https://github.com/iblai/os/commit/b672bd441c387674ec9f0d75b1e00df830d4fb04))

## [0.103.0](https://github.com/iblai/os/compare/v0.102.5...v0.103.0) (2026-07-26)

### Features

- **sidebar:** infinite-scroll pagination for the projects list ([a7302cc](https://github.com/iblai/os/commit/a7302ccc84980d5f1c5c8c66d3ad40163800ed0c))

### Bug Fixes

- **deps:** bump next to 15.5.21 to patch high-severity advisories ([00c0e32](https://github.com/iblai/os/commit/00c0e32e0f8938a26bc6d861fa4eca8935d5dc30))

### Refactors

- **auth:** move the login redirect into a shared @/lib/utils helper ([3c53d61](https://github.com/iblai/os/commit/3c53d619cca2b373d937b1c6175c6cfa1c73c24c))

### Chores

- **deps:** bump @iblai/iblai-js to 1.26.8 ([42b394f](https://github.com/iblai/os/commit/42b394f597867698f354a1554d94f444ebe2c8bf))

### Tests

- **e2e:** isolate the projects journey with a per-test project fixture ([630f5c5](https://github.com/iblai/os/commit/630f5c5321040d3d09b7413c6cb66addbcfad1c9))
- **e2e:** reap leaked test projects in global teardown ([8e3a01d](https://github.com/iblai/os/commit/8e3a01dbd03c30053410badb350270ef3d731a36))

## [0.102.5](https://github.com/iblai/os/compare/v0.102.4...v0.102.5) (2026-07-25)

### Tests

- **e2e:** deflake journey 62 csd-02 against backend auto-titling ([dce701c](https://github.com/iblai/os/commit/dce701c881163a586c076c873dfb4ff97f1b1ae6))

## [0.102.4](https://github.com/iblai/os/compare/v0.102.3...v0.102.4) (2026-07-24)

### Bug Fixes

- **mentor:** adding fix for the RBAC permissions ([5948b7b](https://github.com/iblai/os/commit/5948b7b86189dc54bce06d4468238f6d0ffbec4a))

## [0.102.3](https://github.com/iblai/os/compare/v0.102.2...v0.102.3) (2026-07-24)

### Bug Fixes

- **chat:** let shareable-link sessions bypass the RBAC chat gate ([55501d3](https://github.com/iblai/os/commit/55501d3999643fb5ce590ab80edabf52b3193243))

### Styles

- normalize pre-existing CHANGELOG prettier drift ([2fe046a](https://github.com/iblai/os/commit/2fe046aa522c78d6c25e32cd79018edb0badf735))

### Tests

- **e2e:** add embed access-control and shareable-link page-object helpers ([508bb74](https://github.com/iblai/os/commit/508bb7459a9fab8c0704cbc9257d58874992826e))
- **e2e:** add journey 64 shareable-link RBAC bypass ([e852557](https://github.com/iblai/os/commit/e852557b3c9d064c2a48d5cebdd589d17194ef4b)), closes [#chat](https://github.com/iblai/os/issues/chat)
- **e2e:** record journey 64 coverage ([c4e4127](https://github.com/iblai/os/commit/c4e412752c656f04fa2325f4bd23b9c33e1a63e2))

## [0.102.2](https://github.com/iblai/os/compare/v0.102.1...v0.102.2) (2026-07-23)

### Bug Fixes

- **mentor:** stop retrieved-document sidebar items from being clickable ([2aa4688](https://github.com/iblai/os/commit/2aa4688ce0400a5f8e41d5df2a711747ac5a373a))

### Styles

- normalize pre-existing prettier drift ([69597a2](https://github.com/iblai/os/commit/69597a2821a3897634b9cefc70edf47cbd7f4eec))

## [0.102.1](https://github.com/iblai/os/compare/v0.102.0...v0.102.1) (2026-07-23)

### Bug Fixes

- **mentor:** decouple Shareable Link toggle from embed-form validation ([a3e389f](https://github.com/iblai/os/commit/a3e389f3dad3078151c601c967525d6524f94b1e)), closes [#2153](https://github.com/iblai/os/issues/2153)

### Tests

- **e2e:** clean up mentors created by issue [#2153](https://github.com/iblai/os/issues/2153) shareable-link specs ([f024298](https://github.com/iblai/os/commit/f0242983792558d1c07143b784c3be01317a4ead))

## [0.102.0](https://github.com/iblai/os/compare/v0.101.1...v0.102.0) (2026-07-23)

### Features

- **security:** nonce-based CSP via Next.js middleware ([9cbefa1](https://github.com/iblai/os/commit/9cbefa1de35a4a723550db44c6c2fb3173dc2afa))

### Bug Fixes

- **security:** only emit upgrade-insecure-requests when enforcing ([b6de0ca](https://github.com/iblai/os/commit/b6de0ca46ef51c9c93f27b7efd2a10e37917d688))

## [0.101.1](https://github.com/iblai/os/compare/v0.101.0...v0.101.1) (2026-07-23)

### Bug Fixes

- **security:** patch 3 high-severity transitive advisories ([9b9a509](https://github.com/iblai/os/commit/9b9a5091d0bd03148a4c13b78f65ba4bfd1e6bf0))

### Chores

- **deps:** bump @iblai/iblai-js 1.25.3 → 1.26.7 ([3727180](https://github.com/iblai/os/commit/3727180b18ca25eb715a117f1a55e0082de9b8c0)), closes [#1935](https://github.com/iblai/os/issues/1935)

## [0.101.0](https://github.com/iblai/os/compare/v0.100.1...v0.101.0) (2026-07-22)

### Features

- **mentor:** adding evals features ([eb1c3dd](https://github.com/iblai/os/commit/eb1c3dd11f789e16a2580854e46e8e298173f044))
- **mentor:** adding feature for mentor evaluation ([4b78ca5](https://github.com/iblai/os/commit/4b78ca58e31a4e035ab15d2b14d98f7e82f398be))

### Bug Fixes

- **mentor:** adding unit tests coverage ([51f1b13](https://github.com/iblai/os/commit/51f1b137798be01bacbb7df766ceded6e7249ddb))
- **mentor:** e2e-test changes and the evals listed in the agent settings ([f3c044a](https://github.com/iblai/os/commit/f3c044a7b08cf3dbc3e78dcaeee55783cd41ed24))
- **mentor:** fixing evals tab to show on agent settings ([76a7ec7](https://github.com/iblai/os/commit/76a7ec754042e847510cc2f80c3d47e8874ce51c))
- **mentor:** translations for the tabs names in agent settings ([4752c8b](https://github.com/iblai/os/commit/4752c8be47d39e6b39bc0325eaf260a07755fb13))
- **web-containers:** adding fixes for the evals ([9c3eba5](https://github.com/iblai/os/commit/9c3eba59f496dbf8dc83d55d26e6f1e2948ee710))

### Chores

- **mentor:** version bump for sdk ([779e5d2](https://github.com/iblai/os/commit/779e5d27c64437b54e875744fc76e73cc66d71f3))

## [0.100.1](https://github.com/iblai/os/compare/v0.100.0...v0.100.1) (2026-07-22)

### Bug Fixes

- **mentor:** guard guided-prompts user id in embed mode ([4643817](https://github.com/iblai/os/commit/4643817d7479a014183570931939925ea6b6673a))

### Styles

- normalize prettier formatting drift on main ([1ab36cc](https://github.com/iblai/os/commit/1ab36cc7947de984e5df6c97fddcfff764a98f7c))

### Tests

- **mentor:** cover empty username fallback for guided prompts ([aad4f6c](https://github.com/iblai/os/commit/aad4f6cf0837705cb88731ab9dcadf0d961c49b1))

## [0.100.0](https://github.com/iblai/os/compare/v0.99.0...v0.100.0) (2026-07-21)

### Features

- **mentor:** adding tab updates for agent settings ([9ed1b9a](https://github.com/iblai/os/commit/9ed1b9af748dcc34edc9ff76b2611072cf6594b5))
- **web-containers:** more fixes for the tabs ([06aad02](https://github.com/iblai/os/commit/06aad02dcccf0a95c2cdd6d65531217803f0f78e))

### Bug Fixes

- **e2e-test:** fixing coverage checkpoints ([0c618ea](https://github.com/iblai/os/commit/0c618eaad7a9b6b5730bcd820bffd1c60156cfab))
- **e2e-test:** fixing journey 50 and 60 test suit ([12d194c](https://github.com/iblai/os/commit/12d194c78a4cd8b1b1072910eb53304718c260ee))
- **e2e-tests:** adding fix for the merge conflicts ([3a63977](https://github.com/iblai/os/commit/3a63977d94b2a467b5167ca6848b84ea9a4e451a))
- **e2e-tests:** adding fixes for the e2e tests ([b7fe0cf](https://github.com/iblai/os/commit/b7fe0cf73cf795ded3de370a461ff22142f3fc43))
- **e2e-tests:** some more fixes for the tests ([c0c280a](https://github.com/iblai/os/commit/c0c280a1e33b9f7a93e5e8dee87350cafcbf1f4f))
- **mentor:** fix for the e2e tests ([1fa281a](https://github.com/iblai/os/commit/1fa281a07657a5a1269be29e45d30a484c0fd9e6))

## [0.99.0](https://github.com/iblai/os/compare/v0.98.7...v0.99.0) (2026-07-21)

### Features

- **mentor:** add first-human-message and latest-timestamp helpers ([c52d4da](https://github.com/iblai/os/commit/c52d4da8fe2817ffaf18e8c0055d3fd26143b25b))
- **mentor:** add search-chats placeholder translations ([981c3a2](https://github.com/iblai/os/commit/981c3a2fe0e49090f01111d0cb3bc65b009d8550))
- **mentor:** add searchable chats dialog with recency grouping ([163b713](https://github.com/iblai/os/commit/163b713d8e1c57a700d950b31f3cf432d2997733))
- **mentor:** paginate recent chats with search and title labels ([fe0e9da](https://github.com/iblai/os/commit/fe0e9da00825262e7bb0583639df08dbd9b542a6))
- **mentor:** wire chats module and search dialog into the sidebar ([418a09b](https://github.com/iblai/os/commit/418a09ba7c326dcaa095ecdd929da775ba18894f))

### Bug Fixes

- **e2e:** locate sidebar chat rows by session id, not sent text ([8bbb3e6](https://github.com/iblai/os/commit/8bbb3e6b964525545657753d8aee62c03ba2f752))
- **e2e:** unbreak LTI key/tool journeys hit by dead reaper + broken list pagination ([02234bf](https://github.com/iblai/os/commit/02234bf5851f312f2b5f7d89a10438fd3f4c4c25))
- **mentor:** drop red styling from the recent-chat delete menu item ([6535aee](https://github.com/iblai/os/commit/6535aee90d12dd0a7f93222118cb484ac89d7e13))
- **sidebar:** hide Search chats from anonymous users ([e732e74](https://github.com/iblai/os/commit/e732e74620bd29d93775a77a7d36f5f40e2bf519))

### Refactors

- **mentor:** extract sidebar chat history into a chats module ([f4ade9b](https://github.com/iblai/os/commit/f4ade9ba50d93f63ac5b7ea4cff315366c65e19e))

### Chores

- **deps:** bump @iblai/iblai-js to 1.22.3 ([c2cc5a9](https://github.com/iblai/os/commit/c2cc5a9ecd842d458e9a287efd27d71234e3cfdc))
- **tauri:** release app-v0.95.5 ([38b9e06](https://github.com/iblai/os/commit/38b9e06fee0c3aeaca6dd747a0547fec69cb5d39))

### Styles

- **mentor:** tidy the chat search dialog input and empty state ([af8bd3e](https://github.com/iblai/os/commit/af8bd3edb7758ab19b6ac842c6f5e930920da25a))

### Tests

- **e2e:** add chat search dialog journey (56) ([88b8567](https://github.com/iblai/os/commit/88b8567bbf267df0556e9633bfe2ad1ec95f2e8d))
- **mentor:** cover recent-chats search, pagination, and title label ([3e626f8](https://github.com/iblai/os/commit/3e626f8c2098c3babf0ad48144e37bf7d19fb731))

### CI

- add manually dispatched e2e workflow for any staging domain ([1a06676](https://github.com/iblai/os/commit/1a0667672c2c1a8b8760d65b4be00c5722c6cff0))

## [0.98.7](https://github.com/iblai/os/compare/v0.98.6...v0.98.7) (2026-07-20)

### Bug Fixes

- **ci:** make tauri-bump resilient so autoversion always tags a release ([540ecc3](https://github.com/iblai/os/commit/540ecc3baaaa488e403bfdb77b4db16ee19633e0))

## [0.98.6](https://github.com/iblai/os/compare/v0.98.5...v0.98.6) (2026-07-20)

### Bug Fixes

- **desktop:** round the app icon corners into a native macOS squircle ([5c24c6d](https://github.com/iblai/os/commit/5c24c6d225955b6785522ae37df54b4f481fa1b7))

## [0.98.5](https://github.com/iblai/os/compare/v0.98.4...v0.98.5) (2026-07-20)

### Bug Fixes

- **markdown:** unwrap LLM $…$ styling wrappers so they render as prose ([eccdd25](https://github.com/iblai/os/commit/eccdd25b2ee992666120e0bb3d20e0f945f14db8))

### Refactors

- **markdown:** extract preprocessLaTeX into its own module ([ae17f53](https://github.com/iblai/os/commit/ae17f53b202a1186f4c164cb25cb683b014723f4))

### Styles

- normalize CHANGELOG to prettier ([86c4b61](https://github.com/iblai/os/commit/86c4b61df55d795504ec6207cecce75fb449045e))

## [0.98.4](https://github.com/iblai/os/compare/v0.98.3...v0.98.4) (2026-07-20)

### CI

- **e2e:** prune old docker images on stg deploy so the box never fills ([8982753](https://github.com/iblai/os/commit/8982753ec113224dda356a4c79102bcdf08e622b))

## [0.98.3](https://github.com/iblai/os/compare/v0.98.2...v0.98.3) (2026-07-20)

### Bug Fixes

- **chat:** add sanitizePromptParam sanitizer and length cap ([24a1984](https://github.com/iblai/os/commit/24a198476d139b9b8e26f4a9e81426509e9bce8f))
- **chat:** sanitize the ?prompt= deep-link param at chat entry ([053cf84](https://github.com/iblai/os/commit/053cf8469e9c5b5adeb4db3399fbfb2a22495246))
- **chat:** strip bidirectional control chars in sanitizePromptParam ([a8a757e](https://github.com/iblai/os/commit/a8a757e6f3eb5a5a5ef69f86fceb0de05481d43e))

### Documentation

- **e2e:** note bidi-control coverage in prompt-injection journey ([133520f](https://github.com/iblai/os/commit/133520f09b1ca14a7dec50936bace64db29e6c1a))
- **e2e:** record prompt-sanitization coverage ([e16ff8c](https://github.com/iblai/os/commit/e16ff8c687bf756a65728706b319343adf9c4326))

### Styles

- normalize CHANGELOG and docs to prettier after v0.96.2 merge ([61b8294](https://github.com/iblai/os/commit/61b829447173a6ff4049e69082d0d865c8805296))
- normalize CHANGELOG to prettier after v0.98.1 merge ([5f055c5](https://github.com/iblai/os/commit/5f055c545d07ef228c2c353601f086c119b68100))

### Tests

- **chat:** unit-test sanitizePromptParam and sanitized prompt forwarding ([421708d](https://github.com/iblai/os/commit/421708d8bc123075ce6859c3bb4eca1910c1cf08))
- **e2e:** cover ?prompt= sanitization scenarios ([668c69e](https://github.com/iblai/os/commit/668c69e0bf81780677f3072ce5d677e76ee69adc))
- **e2e:** make Journey 3 profile-dropdown test use a real new user ([30ab73f](https://github.com/iblai/os/commit/30ab73f4625e98f4314544bfc53f055e53a7f1fe))
- **e2e:** skip flaky cp-chat-06 private-context test pending [#2186](https://github.com/iblai/os/issues/2186) ([1a806f1](https://github.com/iblai/os/commit/1a806f1bfba522881cee3dfb0932ff2e4e0e794f))

## [0.98.2](https://github.com/iblai/os/compare/v0.98.1...v0.98.2) (2026-07-20)

### Documentation

- **readme:** consistent "Download for X" CTAs with official platform logos ([290e2f4](https://github.com/iblai/os/commit/290e2f476bf3fc866903aacc16afe8d221de0346))
- **readme:** redesign landing README with download buttons and case studies ([b269084](https://github.com/iblai/os/commit/b269084518b8ff473dc25994fac23face5439697))
- **readme:** tweak header labels, web-first CTA, trim stats strip ([cb6c544](https://github.com/iblai/os/commit/cb6c5445a9589b07b106ed539ced43e2139c2211))

## [0.98.1](https://github.com/iblai/os/compare/v0.98.0...v0.98.1) (2026-07-17)

### CI

- update stg1 E2E host IP 32.196.111.179 -> 98.82.66.78 ([5ad2e5b](https://github.com/iblai/os/commit/5ad2e5b2c44f500584f663389b81dcc170f15958))

## [0.98.0](https://github.com/iblai/os/compare/v0.97.0...v0.98.0) (2026-07-16)

### Features

- **seo:** add SEO foundation (robots, sitemap, manifest, metadata, JSON-LD) ([e93fc91](https://github.com/iblai/os/commit/e93fc91c2bf28330c28d73606210075a5feb734c))
- **seo:** index public mentor pages with rich metadata + JSON-LD ([874bfc3](https://github.com/iblai/os/commit/874bfc3546d825474b2802ab1dea44ac44b627f1))
- **seo:** make the explore mentor-directory pages indexable ([7448aaf](https://github.com/iblai/os/commit/7448aafbf33a213e70174901956ec95713287e29))
- **seo:** noindex rich OG cards for shared chat pages ([833f7a7](https://github.com/iblai/os/commit/833f7a7e1579b8951c76c329b103ae651121d830))
- **seo:** say "Agents" not "Mentors", list agents on explore, screenshot OG fallback ([f8f0906](https://github.com/iblai/os/commit/f8f0906e3eb03ba19593b705f8345891a404ec3b))

### Bug Fixes

- **seo:** never cache SEO fetches; list only public agents in explore meta ([e74c82b](https://github.com/iblai/os/commit/e74c82b5fe96c7dd1b184a2a0b3c3114bb4e5026))

## [0.97.0](https://github.com/iblai/os/compare/v0.96.2...v0.97.0) (2026-07-16)

### Features

- add dataset curator viewer role on access tab ([10ceacd](https://github.com/iblai/os/commit/10ceacda5752f0435053c646b770cfd5e8beae12))
- add dataset curator viewer role on access tab > test coverage ([8c55bef](https://github.com/iblai/os/commit/8c55bef60508e5f466e0a17dcfc550be41abbbb1))
- add dataset curator viewer role on access tab > test coverage ([8f1d1ee](https://github.com/iblai/os/commit/8f1d1eea5ac2d6b20b91a1b81260145075469993))
- add dataset curator viewer role on access tab > test coverage ([840b7ca](https://github.com/iblai/os/commit/840b7ca70d655246464bec2cefa0fd32ace5f243))
- add DMG release for macos ([583979a](https://github.com/iblai/os/commit/583979ac68326d4bb7d34a9d05b5262e594f90d6))
- add fallbacks for program installations ([c37a136](https://github.com/iblai/os/commit/c37a136979265abb24ab48cf4e63370d56cdc14d))
- add repoll for model manager installation status ([490d31e](https://github.com/iblai/os/commit/490d31e9ce8e3a253b0c34bb9cf1c067042e2566))
- **chat:** add attachment-chip test id ([9c3d558](https://github.com/iblai/os/commit/9c3d55845cc7b377b5b48719055ebd81b291ff21))
- **chat:** add clipboard file extraction helper ([2223179](https://github.com/iblai/os/commit/22231796eeaa9f76e5bfa620f94b315c9946abdd))
- **chat:** convert pasted text and files into uploads ([b7b2b33](https://github.com/iblai/os/commit/b7b2b33e4eada2fb35acf90dc934f794a73c9623))
- **chat:** paginate chat history with infinite scroll-up ([0b42303](https://github.com/iblai/os/commit/0b42303ca94522c47b81810d98eb7dbece73fc8b))
- **chat:** show full mime type on attachment chips ([8152666](https://github.com/iblai/os/commit/81526665d93f34b19cf29426aee564501e12aa1e))
- **config:** add NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY env var ([64db67f](https://github.com/iblai/os/commit/64db67f2653b5c6d7f07735a9471a08e9a39616f))
- **extensions:** add Chrome side-panel extension hosting <agent-ai> ([db59a70](https://github.com/iblai/os/commit/db59a70a37578fc1d5fe73900be529abfff6c8e9))
- **i18n:** internationalize the app with next-intl ([d64292d](https://github.com/iblai/os/commit/d64292daae42c868fc5c818f0b508f53c373e405))
- iblai-js version bumped to 1.20.1 ([76de46a](https://github.com/iblai/os/commit/76de46a3ef17eedcd1514aff8def0bab740e5ae6))
- tenant switcher to be shown when user on other tenants and not main ([e6f2cec](https://github.com/iblai/os/commit/e6f2cec194bc02a35423121c82e4ab22c2f6b59a))
- tenant switcher to be shown when user on other tenants and not main > test coverage ([eeb8e80](https://github.com/iblai/os/commit/eeb8e80fa674e86210c24863ade27f1179f25d37))
- test coverage from uncovered files ([a0faf24](https://github.com/iblai/os/commit/a0faf240d0bdf34c381003cd539f2fd4dd30692f))
- text to speech endpoint now streamable ([b942a0d](https://github.com/iblai/os/commit/b942a0d61e9391819110a2f07d84fa7932ec66c8))
- text to speech endpoint now streamable ([e35226f](https://github.com/iblai/os/commit/e35226ffba068be3265ae9d1fe50258e3a3b2621))
- text to speech endpoint now streamable ([3cc82c5](https://github.com/iblai/os/commit/3cc82c51887c1cdc193d2fffb51d74b3e6f3b148))
- text to speech endpoint now streamable > test coverage ([286ecc3](https://github.com/iblai/os/commit/286ecc3f8676a92438611f9e2fb2eca2eb67b75c))
- user phone support now behind env flag ([d0c9f11](https://github.com/iblai/os/commit/d0c9f1107c3050fcae0c50e3b4a32e7abef00d5a))
- user phone support now behind env flag > test coverage ([e484daa](https://github.com/iblai/os/commit/e484daa4542d1a6acc857367396feeaf24e0b0c2))
- user phone support now behind env flag > test coverage ([c6f2175](https://github.com/iblai/os/commit/c6f21751d9ed2a56e71ff38136dc062e50e496c5))

### Bug Fixes

- **chat:** split thought-process steps on bold delimiters ([c4644f7](https://github.com/iblai/os/commit/c4644f7c66832d0fb12b72ea70ec4c2cde464da1))
- **ci:** copy patches/ before pnpm install in app + e2e Dockerfiles ([d9d4ae8](https://github.com/iblai/os/commit/d9d4ae85fa557c955610b063d6e55fae86cf9f11))
- **config:** treat empty-string env values as unset so paste threshold defaults correctly; harden flaky e2e specs ([98f8014](https://github.com/iblai/os/commit/98f8014f32538915838a593f033d836465fd5bc6))
- **deps:** drop obsolete .yalc web-containers override; use published SDK ([08f5f1b](https://github.com/iblai/os/commit/08f5f1bcc261a4c8bc9e2a8e4031d45524ad1d4c))
- **docker:** copy pnpm-workspace.yaml in e2e image so frozen install sees overrides ([4a43e8d](https://github.com/iblai/os/commit/4a43e8d6a54f93b65580702b2ac045d93af35867))
- **docker:** copy pnpm-workspace.yaml so frozen install sees overrides ([cc9a19e](https://github.com/iblai/os/commit/cc9a19e18d68282a83824db611c01f634e204a06))
- **e2e-test:** fixing e2e test for journey 20 for nested dialouge ([2f1456d](https://github.com/iblai/os/commit/2f1456d1df3206652f013e16495cc6e49a0bd4ef))
- **e2e-test:** fixing voice chat tests to have dedicated mentor to perform tests ([c0a67cd](https://github.com/iblai/os/commit/c0a67cd4c9905d61292b4831c011b75ff70a45e3))
- **e2e-test:** more fixes for journey 20 ([e798dde](https://github.com/iblai/os/commit/e798dde72d6a208ebbb3455c5dfe647aa510a207))
- **e2e:** fixing flaky tests for journey 44 and 45 ([3641da8](https://github.com/iblai/os/commit/3641da83ea2e26e7a588d5503afcd1288abe766c))
- **embed:** remove redundant auth-redirect from embed snippet ([03653e3](https://github.com/iblai/os/commit/03653e37e4ef0710b1eaa9d2f8306d652b7e4e17))
- failing playwright test fix ([b7099b2](https://github.com/iblai/os/commit/b7099b25280fe16949f8a7da887de9b58a92550c))
- **i18n:** force dynamic rendering so cookie-based locale doesn't break build ([6704e41](https://github.com/iblai/os/commit/6704e41e7b961ff9946cd8ce1c16caecd2f737e0))
- **mentor:** add private mode for embed and smaller screens ([9883fe0](https://github.com/iblai/os/commit/9883fe0e5053d3a94cc951f1c520455cdd7a242a))
- **mentor:** adding fix for the comments and coverage fixes ([11e9256](https://github.com/iblai/os/commit/11e925643987999f6de842f526516369e961983f))
- **mentor:** fixing pnpm-lock file ([73fe0a6](https://github.com/iblai/os/commit/73fe0a6b5ec3406ad101b5a6d9b13010d3bbe816))
- **mentor:** load agent picker from ai-search endpoint ([ed37247](https://github.com/iblai/os/commit/ed37247aaae76468ce6fb99a0ca07e7fda96fced))
- **mentor:** match Advanced CSS/JS tooltip styling to the rest ([d7b6b30](https://github.com/iblai/os/commit/d7b6b30000d6eea787357298664f42509cfff7fa))
- **mentor:** more fix for the extra comments ([1aabcaf](https://github.com/iblai/os/commit/1aabcafec250533910aedf41262b408c31585aab))
- **mentor:** restore recent chats refetch after first AI response ([4407f4f](https://github.com/iblai/os/commit/4407f4f466c98375301cac5131440deaed7f04a9))
- **mentor:** unify explore agents section onto ai-search endpoint ([e0d9f95](https://github.com/iblai/os/commit/e0d9f951cf764f79da966b4f0cb280cca51bebc8))
- playwright tests issues fixed ([2ceb57c](https://github.com/iblai/os/commit/2ceb57cb116be29c9b7863482f2d6c10e9a457ce))
- playwright tests issues fixed > test coverage ([960a4b6](https://github.com/iblai/os/commit/960a4b61f30abc7c849c241f9a9be65f18f218ff))
- **projects:** block navigation into agentless projects ([c4cd0c3](https://github.com/iblai/os/commit/c4cd0c3364ccf578a9fdbf13ee015ddeabf4ca60))
- **projects:** redirect to projects list when mentorId is missing ([88f7485](https://github.com/iblai/os/commit/88f7485e25e372990d9076823553fca837ef86dc))
- **settings:** use "Enable …" wording for three capability toggles ([b637e74](https://github.com/iblai/os/commit/b637e74460d8175a8685cb6c1acc05295c3c96a4))
- test journey-20 ([fe5fe37](https://github.com/iblai/os/commit/fe5fe37f3e1a2954cbf70708fe6d5c7b6f9a95d3))

### Chores

- bump iblai sdk to 1.20.12 ([1ad1fd8](https://github.com/iblai/os/commit/1ad1fd886778bbb28487c55491f9420ad46a18eb))
- bumper iblai-js to 1.20.11 ([dee2aa3](https://github.com/iblai/os/commit/dee2aa335043f4375fbf324dad16116623c6082d))
- **deps:** bump @iblai/iblai-js to 1.20.11 ([673b1d4](https://github.com/iblai/os/commit/673b1d440f2984d8bb22a2fcd89c72e7153412f4))
- **deps:** bump @iblai/iblai-js to 1.20.5 ([e5c0ab4](https://github.com/iblai/os/commit/e5c0ab43711c20b27a866f422aa710dcd3c8cefe))
- **e2e:** restore Journey 61 LaTeX/Math Rendering coverage from main [skip ci] ([43fbfa9](https://github.com/iblai/os/commit/43fbfa9f4d23b46754e6e501a1a96f0ca9b3f9bb))
- **env:** document NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY ([e6573c8](https://github.com/iblai/os/commit/e6573c8c0a44575a1d62b5a02a3a4f4119480567))
- **env:** wire NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY into runtime env ([e83881f](https://github.com/iblai/os/commit/e83881f45de8c48f29a810a5712d9132d6e1a3aa))
- **format:** apply prettier to drifted files ([34cd6dc](https://github.com/iblai/os/commit/34cd6dc77402f5a9709b649b352e0edf7c0e6f7a))
- **format:** prettier sweep of pre-existing drift ([ad8b4d3](https://github.com/iblai/os/commit/ad8b4d3c9fa4eb251a5e5cace2f4fe90697aad92))
- **mentorai:** version bump for iblai-js ([d45436f](https://github.com/iblai/os/commit/d45436fc4be1cfdfa8b3fb4eba6c9d919732a95e))
- **mentor:** remove orphaned recent/pinned message components ([0c8e234](https://github.com/iblai/os/commit/0c8e23445fbf2eb6f2f7c4ba11090828eefbac97))
- rebase against main ([9ea9310](https://github.com/iblai/os/commit/9ea9310d05281559537923810760257b45bfa224))
- **release:** v0.75.12 ([b7a6869](https://github.com/iblai/os/commit/b7a686957458719f62f31d2ec315f4c65fc89f72))
- **release:** v0.75.13 ([3824cec](https://github.com/iblai/os/commit/3824cec4306d383bb22a3643199fde8c39c377a1))
- **release:** v0.75.14 ([b20ae54](https://github.com/iblai/os/commit/b20ae54e9e557cc6df780faf8cc6b40a8f35a99a))
- **release:** v0.75.15 ([9e5086e](https://github.com/iblai/os/commit/9e5086e9a25960a4ca976441177f3f30d3617097))
- **release:** v0.75.16 ([aa7cfae](https://github.com/iblai/os/commit/aa7cfaeb8a4a4180317922c3b24a1adef12a9fe9))
- **release:** v0.75.17 ([d07fe07](https://github.com/iblai/os/commit/d07fe07401c277f130e8f4aa5dd87a7254669788))
- **release:** v0.76.0 ([4216f51](https://github.com/iblai/os/commit/4216f51da71b8d55d2490ae02561935c3fb1cee4))
- **release:** v0.77.0 ([7ed4305](https://github.com/iblai/os/commit/7ed4305febe062a15d74886470a877ea315d2aab))
- **release:** v0.78.0 ([1e763d7](https://github.com/iblai/os/commit/1e763d78f0bb3c1bd4a2a99d30ec9934d73ba03e))
- **release:** v0.78.1 ([7c67ac8](https://github.com/iblai/os/commit/7c67ac8f4236ca61193f19a46ade320f5ee779d3))
- **release:** v0.79.0 ([96c01b2](https://github.com/iblai/os/commit/96c01b292dfeba015e531d5221812313c3ae3593))
- **release:** v0.80.0 ([320ee9f](https://github.com/iblai/os/commit/320ee9f6f1ae92de3849824cc84285930bd3594f))
- **release:** v0.80.1 ([3fe198d](https://github.com/iblai/os/commit/3fe198d74938faf3b66759a3c1872cb036a42565))
- **release:** v0.80.2 ([90c6d59](https://github.com/iblai/os/commit/90c6d59e2b3b5e705eefec4fc326541d218300da))
- **release:** v0.81.0 ([529ac28](https://github.com/iblai/os/commit/529ac2877e685289d0e55d9c203de63175e7a1da))
- **release:** v0.81.1 ([012c16e](https://github.com/iblai/os/commit/012c16e72bc6fe5bb85fb171f76b1f5a191a30a4))
- **release:** v0.82.0 ([32d18d4](https://github.com/iblai/os/commit/32d18d41a598b502df8802f1300331fecb3721d7))
- **release:** v0.82.1 ([7d842fa](https://github.com/iblai/os/commit/7d842faf92c91eb629e664a0ccce16317e954350))
- **release:** v0.83.0 ([e02bc8b](https://github.com/iblai/os/commit/e02bc8b51f3a24c115a4452e6b5d8eee237f9879))
- **release:** v0.84.0 ([07fc4ca](https://github.com/iblai/os/commit/07fc4cafcb1c4aad7a3ae32774add57a919467c8))
- **release:** v0.84.1 ([0855cbc](https://github.com/iblai/os/commit/0855cbc58c2aadfc2e6c53df8ed04db1e9886890))
- **release:** v0.84.2 ([4209f2e](https://github.com/iblai/os/commit/4209f2ee12cc5ca47367aa9f5a526cccb04607f2))
- **release:** v0.84.3 ([9b9ba67](https://github.com/iblai/os/commit/9b9ba6773bbd2e809ef9df010ba948b1f572143b))
- **release:** v0.85.0 ([41309aa](https://github.com/iblai/os/commit/41309aa2e20c676fcd66a191e581bf2af70e88db))
- **release:** v0.86.0 ([5f46e0d](https://github.com/iblai/os/commit/5f46e0d62a04a409d8750e70aba6d23e326d5d1c))
- **release:** v0.87.0 ([9476e42](https://github.com/iblai/os/commit/9476e4230951bc405bae69ad27979d8230ab1863))
- **release:** v0.87.1 ([ef1cb6a](https://github.com/iblai/os/commit/ef1cb6a55a2f6e22956279ae033b890d63e8977a))
- remove accidentally-committed .claude/agent-memory ([5ba6cb5](https://github.com/iblai/os/commit/5ba6cb56a7de2ab42c4ccd24251d5d081f0acfc1))
- remove auto generated files ([99e9729](https://github.com/iblai/os/commit/99e9729da0286955c5059106d7a65b945f7755e3))
- replace yalc web-containers override with published 1.10.10 ([3be9de9](https://github.com/iblai/os/commit/3be9de95f77903109882e84200952e9a8314db24))
- update iblai-js number to npm release ([7d906f5](https://github.com/iblai/os/commit/7d906f5a98b5ead882c463aa56283867cdcfa06e))
- update lockfile ([3361112](https://github.com/iblai/os/commit/3361112087c5d311e1cee99768c50c098829d9e2))

### Tests

- **chat:** cover file attachments list component ([755443b](https://github.com/iblai/os/commit/755443b51829ea894292e666f6b4c6f513f0357d))
- **chat:** cover thought-process step splitting ([1c47d78](https://github.com/iblai/os/commit/1c47d78c83bd4facfef050192344be0a848cc2a9))
- **e2e:** align Enhanced RAG locators with shipped "Enhanced document retrieval" label ([4aaa372](https://github.com/iblai/os/commit/4aaa372cc6bd98cb7dced02ab6fd6ce88259b9cc))
- **e2e:** cover chat paste-to-attachment journey ([7c1ef24](https://github.com/iblai/os/commit/7c1ef24d8b394662463df0b868820221821c37ff)), closes [#1993](https://github.com/iblai/os/issues/1993)
- **e2e:** cover recent chats refresh after first AI response ([0760c16](https://github.com/iblai/os/commit/0760c1630ce3916d5d1f1e14deafcd260f9b630d))
- **e2e:** gate prompt-injection TC3 on streaming completion ([a81f91b](https://github.com/iblai/os/commit/a81f91b5445e3595acc7915ca7402bd726809f3b))
- **e2e:** harden journey 47 tool-call assertions for live LLM ([99d61b3](https://github.com/iblai/os/commit/99d61b3d077ea2adab4da97c797a0de7cbb6fcc5))
- **e2e:** match Add Resources modal by accessible name to avoid strict-mode race ([1055ceb](https://github.com/iblai/os/commit/1055cebf42300355ddf3ea03c011516d01158b35))
- **e2e:** match tasks-tab description by stable prefix ([c4cfdff](https://github.com/iblai/os/commit/c4cfdff161c753e483acf828c463b7d77e6efbbc))
- **e2e:** park emb-10 Optimize Page Context Tokens as fixme ([10370f9](https://github.com/iblai/os/commit/10370f9091288d1e6ab09b50980223974b5ba5ed))
- **e2e:** renumber tool-call journey 47 -> 52 to resolve collision ([b892c17](https://github.com/iblai/os/commit/b892c1740e5c10231b32e4e9860a2f7ca2f2f43f))
- **e2e:** revert chat textarea locator to role+name ([4f7b7fe](https://github.com/iblai/os/commit/4f7b7fe6dd84898bce7782961a22cd76b9636f27)), closes [#chat-input-textarea](https://github.com/iblai/os/issues/chat-input-textarea)
- **e2e:** update selectors and coverage for "Enable …" toggle labels ([7e12066](https://github.com/iblai/os/commit/7e12066513f1119fd7f5cf702ea50c9f15bcf52e))
- **e2e:** widen project agent-card wait for slow agent loads ([ae7b24d](https://github.com/iblai/os/commit/ae7b24df0450b273185b38d052f141c73c7cbfb4))
- **mentor:** cover ai-search agent picker hook and grid ([adb6fc1](https://github.com/iblai/os/commit/adb6fc1bb32ae93c06f51da39c960f9e74fcb023))
- **mentor:** cover recent chats first-response refetch effect ([17bb6ba](https://github.com/iblai/os/commit/17bb6ba66bdc3c02ccfe68705d0daac8d3e8eb59))
- **mentor:** update explore agents tests for unified endpoint ([96dd981](https://github.com/iblai/os/commit/96dd981a6f0041eca40acd231e3f0df5674ea321))

## [0.96.2](https://github.com/iblai/os/compare/v0.96.1...v0.96.2) (2026-07-16)

### Bug Fixes

- **2109:** decide math vs currency with Pandoc's rule ([fa11d98](https://github.com/iblai/os/commit/fa11d988be90cad61d6dcb24840147c5e5cddf5d))
- **chat:** normalize shared-chat message content to a string ([eadce24](https://github.com/iblai/os/commit/eadce245b5e5032cb1e53111afcc95492d2da44b))
- **chat:** render inline math sharing a line with currency ([53a3652](https://github.com/iblai/os/commit/53a36521a7d26a0fcf6831678acf4440c24c617c))
- **markdown:** mask code before LaTeX preprocessing ([26ce73c](https://github.com/iblai/os/commit/26ce73c172d31455f39c4e148bbff84da82e282d))
- **markdown:** stop list items clipping their own markers ([2d41d13](https://github.com/iblai/os/commit/2d41d138f5555ffaf82836cb98c646fcfc76d719))

### Tests

- **chat:** cover inline math vs currency in preprocessLaTeX rendering ([642fcd6](https://github.com/iblai/os/commit/642fcd6ba3350896602b11aa52ef21891a0480ed))
- **e2e:** add journey 61 for chat LaTeX/math rendering ([aafb426](https://github.com/iblai/os/commit/aafb426f245360f54785d6d9638786284caa3b2a))

## [0.96.1](https://github.com/iblai/os/compare/v0.96.0...v0.96.1) (2026-07-16)

### Chores

- **deps:** bump serde_with 3.20.0 → 3.21.0 in src-tauri ([5259fe6](https://github.com/iblai/os/commit/5259fe6c05e307f17d0c99c1caaaa25827ea89a2))
- **tauri:** release app-v0.95.4 ([58b9501](https://github.com/iblai/os/commit/58b950110d01c6ee1089e894687b0658d7a26c92))

## [0.96.0](https://github.com/iblai/os/compare/v0.95.13...v0.96.0) (2026-07-16)

### Features

- **ci:** self-signed Windows build pipeline (x64 + arm64) ([9a4835a](https://github.com/iblai/os/commit/9a4835a17ed753607eda2fa6fbd750a73c42f14b))

### CI

- harden the self-signed Windows build pipeline (research-backed) ([ae1ad7b](https://github.com/iblai/os/commit/ae1ad7bed000073d8911a8604d16c95896c7cc06))

## [0.95.13](https://github.com/iblai/os/compare/v0.95.12...v0.95.13) (2026-07-16)

### Documentation

- **readme:** link iOS/Android store pages, raise Available On section ([9eef885](https://github.com/iblai/os/commit/9eef885a8d932cfcb9a91655aaf7fbc7e93b0a68))

## [0.95.12](https://github.com/iblai/os/compare/v0.95.11...v0.95.12) (2026-07-15)

### CI

- **audit:** don't block PRs when npm's audit endpoint is retired (410) ([33d79fe](https://github.com/iblai/os/commit/33d79fe7d8907f703626bb6b6146013f6ae34160)), closes [#339](https://github.com/iblai/os/issues/339)

## [0.95.11](https://github.com/iblai/os/compare/v0.95.10...v0.95.11) (2026-07-15)

### Bug Fixes

- chat privacy failing playwright test fixed ([51276f8](https://github.com/iblai/os/commit/51276f89f77f5cec9df79a240cb638eb9b0ba1df))
- **e2e:** stabilize ?prompt= dedup test against mid-stream reloads ([2fd82ea](https://github.com/iblai/os/commit/2fd82ea47ce5f2240dbac865d723d07b78ae39e5))
- upgrade package modal redirect url upgraded ([7a3f02e](https://github.com/iblai/os/commit/7a3f02e96ecd06829407b2a90002b40722472e61))
- upgrade package modal redirect url upgraded > test coverage ([babb1dc](https://github.com/iblai/os/commit/babb1dc8791ddca64462a901f4afaa1f63667b83))

### Chores

- bump iblai-js to 1.22.6 ([d6e8903](https://github.com/iblai/os/commit/d6e8903710f2718c5f15513fb02cfd5c6c66e46a))
- **deps:** bump @iblai/iblai-js to 1.25.1 ([9c1d8ca](https://github.com/iblai/os/commit/9c1d8caa9500be44498e1de440ee601b43f3a407))

## [0.95.10](https://github.com/iblai/os/compare/v0.95.9...v0.95.10) (2026-07-15)

### Tests

- **e2e:** fixme journey-60 LTI key/tool tests blocked on a backend issue ([04b424c](https://github.com/iblai/os/commit/04b424c1ef8eed91372a325e63bd768e559272da))

## [0.95.9](https://github.com/iblai/os/compare/v0.95.8...v0.95.9) (2026-07-14)

### Documentation

- **e2e-agent:** require MentorTracker cleanup for mentor-creating tests ([87e5166](https://github.com/iblai/os/commit/87e5166a89d970b7fbc60c87332c426c4f017ae9))

### Tests

- **e2e:** clean up agents created during tests to stop DB accumulation ([b29c8e8](https://github.com/iblai/os/commit/b29c8e87e7fcdd5f05607bff8d715c8fab7c1a37))

## [0.95.8](https://github.com/iblai/os/compare/v0.95.7...v0.95.8) (2026-07-14)

### Bug Fixes

- **auth:** require a valid edx_jwt_token for a non-expired session ([53e961f](https://github.com/iblai/os/commit/53e961f7781167148ffb6c8acf963448c3da3ddd))

## [0.95.7](https://github.com/iblai/os/compare/v0.95.6...v0.95.7) (2026-07-13)

### CI

- **pr-gate:** run vitest unit tests in the Required PR workflow ([dbea82a](https://github.com/iblai/os/commit/dbea82a2bf35529c6195fb8ab1b631d2b2b09ce4))

## [0.95.6](https://github.com/iblai/os/compare/v0.95.5...v0.95.6) (2026-07-13)

### Documentation

- **readme:** link the macOS row to the latest build download ([238bc6d](https://github.com/iblai/os/commit/238bc6d16346989f0fc1f4a52542918f8c8bbab3)), closes [#download](https://github.com/iblai/os/issues/download)

## [0.95.5](https://github.com/iblai/os/compare/v0.95.4...v0.95.5) (2026-07-13)

### CI

- harden tauri auto-version against release race + re-run double-bump ([5c135c2](https://github.com/iblai/os/commit/5c135c2060b2b03a44efc476f62f5a83a3d97f02)), closes [#2](https://github.com/iblai/os/issues/2) [#3](https://github.com/iblai/os/issues/3)

## [0.95.4](https://github.com/iblai/os/compare/v0.95.3...v0.95.4) (2026-07-11)

### CI

- version the macOS/tauri app independently and auto-ship DMGs ([2e79784](https://github.com/iblai/os/commit/2e79784e5e56ed5df2b126571ba3ad4386f58b63))

## [0.95.3](https://github.com/iblai/os/compare/v0.95.2...v0.95.3) (2026-07-10)

### Bug Fixes

- **e2e-test:** fixing privacy chat test to add wait to send next message ([7e5f820](https://github.com/iblai/os/commit/7e5f820987a030d58cd34f652ebef2a38569e29f))

## [0.95.2](https://github.com/iblai/os/compare/v0.95.1...v0.95.2) (2026-07-10)

### Bug Fixes

- update checkout ecommerce playwright test to empty browser session ([3d27eca](https://github.com/iblai/os/commit/3d27eca554fc50fb5c37f92443f9c2ea45bf6cdf))

## [0.95.1](https://github.com/iblai/os/compare/v0.95.0...v0.95.1) (2026-07-09)

### Bug Fixes

- **test:** repair chat-input-form unit suite red on main ([87cf07c](https://github.com/iblai/os/commit/87cf07ccb779548e3e8171c819e20754c981e82d))

### Documentation

- **readme:** document IBL_TENANT & IBL_ALLOW_IN_APP_PURCHASE build flags ([3b486c5](https://github.com/iblai/os/commit/3b486c57bef79b50a244bf5e813c400c3fffc079))

## [0.95.0](https://github.com/iblai/os/compare/v0.94.0...v0.95.0) (2026-07-09)

### Features

- **tauri:** lock a build to a single tenant ([8429e32](https://github.com/iblai/os/commit/8429e32c5561a632df979b3c422b6a57e44e2d8d))

### CI

- reuse macOS DMG workflow with versioning and README downloads ([0081075](https://github.com/iblai/os/commit/0081075a8f279bbeda51300b4a40f776ec996f3a))

## [0.94.0](https://github.com/iblai/os/compare/v0.93.1...v0.94.0) (2026-07-08)

### Bug Fixes

- **e2e-test:** fix for the e2e tests for tasks ([2050cb7](https://github.com/iblai/os/commit/2050cb71578a7d4d771431c59a3ff9f46db78cb5))
- **e2e-test:** more fixes for the e2e tests ([3655577](https://github.com/iblai/os/commit/365557761457aa4a0790b6e5cb3e007b7a40da50))
- **e2e-tests:** adding fixes for lti tests ([07e9ee1](https://github.com/iblai/os/commit/07e9ee1f77e81aaecc4a6b2315f805a04001a2f7))
- **e2e-tests:** fixing e2e tests for lti ([b9cc7d7](https://github.com/iblai/os/commit/b9cc7d79d54278b7b754dd641a63cd4a698de6be))
- **e2e-tests:** fixing e2e tests for task tab and sdk version bump ([681657a](https://github.com/iblai/os/commit/681657a7d8af2e81fb5b979ab6e4eeedff5f45ad))
- **e2e-tests:** fixing playwright tests for lti ([e6e28b1](https://github.com/iblai/os/commit/e6e28b1db8295cee7e9ab9c1e10aa58f1342037d))
- **e2e-tests:** fixing test cover for journey 56 to 57 ([0aea5ad](https://github.com/iblai/os/commit/0aea5ad37fcfa90b9160accbc5c699c8cfba3689))
- **e2e-tests:** journey updates for tests coverage ([34613af](https://github.com/iblai/os/commit/34613af2f311e133d8a7d7afffae848ad5ce4b90))
- **mentor:** fixing tests for jounery 14 ([09bd905](https://github.com/iblai/os/commit/09bd90556082b234a39db88ab5719a509900502a))
- **mentor:** fixing tests for jounery 14 ([d8df25e](https://github.com/iblai/os/commit/d8df25ed7f8df7c9aa6169582c828b13b4d72ac2))
- **mentor:** translation for lti, e2e test and checkpoints fixes ([ffe6993](https://github.com/iblai/os/commit/ffe6993e536b0ffc85855ec4aab3585e92576c0c))

## [0.88.4](https://github.com/iblai/os/compare/v0.93.1...v0.94.0) (2026-07-01)

### Features

- **e2e-tests:** adding e2e tests for lti ([97d6e4e](https://github.com/iblai/os/commit/97d6e4ee30a2bb03616bfa984f094d49ef347f06))

### Bug Fixes

- **e2e-tests:** fixing journey 20 for the nested dialouge multiple elements ([c0eb757](https://github.com/iblai/os/commit/c0eb7570b6f511cc6e8c6e56b4637154bd49ede8))
- **mentorai:** version bump for iblai-js ([549dd1d](https://github.com/iblai/os/commit/549dd1dcaeb7fd4f9ec6f7c9a56d982045abcf38))

## [0.93.1](https://github.com/iblai/os/compare/v0.93.0...v0.93.1) (2026-07-08)

### Bug Fixes

- **chat:** preserve LaTeX delimiters in preprocessLaTeX currency escape ([7502422](https://github.com/iblai/os/commit/75024224f69060780e3646ea40375fe891c2ebb7))

### Chores

- normalize CHANGELOG formatting via prettier ([f60d24b](https://github.com/iblai/os/commit/f60d24bd81b32e88f65fa1ecc11de218cf279f91))

### Tests

- **chat:** cover LaTeX delimiter preservation and KaTeX rendering ([3a01172](https://github.com/iblai/os/commit/3a01172acfb5762d6b03f7edca93f70e8dfc4fc2))

## [0.93.0](https://github.com/iblai/os/compare/v0.92.4...v0.93.0) (2026-07-08)

### Features

- ecommerce playwright full flow coverage with credit cleanup ([ceb5612](https://github.com/iblai/os/commit/ceb56121d056f34faab247af93c612b4aac41a9e))
- ecommerce playwright full flow coverage with credit cleanup ([b463105](https://github.com/iblai/os/commit/b463105a33b7e5c6cddec87801367f7459e157fa))
- ecommerce playwright full flow coverage with credit cleanup ([d7d3e67](https://github.com/iblai/os/commit/d7d3e6726d5768d749c685c2a721145ea4a72caa))
- ecommerce playwright full flow coverage with credit cleanup > misleanding env example fixed ([de30e48](https://github.com/iblai/os/commit/de30e484bcfb78268a7cdf1119552026c20aab07))

## [0.92.4](https://github.com/iblai/os/compare/v0.92.3...v0.92.4) (2026-07-08)

### Bug Fixes

- **sidebar:** hide chat export for students when tenant setting is off ([7854e52](https://github.com/iblai/os/commit/7854e521ebcb438e55d39ba1b615aaa67f5c9cda))
- **sidebar:** preserve embed mode when selecting a chat from history ([67e74db](https://github.com/iblai/os/commit/67e74db2841c9585b31722885fbf84d37cb61e26)), closes [#2067](https://github.com/iblai/os/issues/2067)
- **sidebar:** restore pre-rewrite chat-selection page routing ([b06c969](https://github.com/iblai/os/commit/b06c969b4122a872ca59a76dc5683f69868006e3)), closes [#2067](https://github.com/iblai/os/issues/2067)
- **tests:** skip journey 43 for now ([13e5b89](https://github.com/iblai/os/commit/13e5b891ea5c40b7507199e404c1265788cdcbe2))

### Chores

- **deps:** bump @iblai/iblai-js to 1.22.2 ([0d6248b](https://github.com/iblai/os/commit/0d6248bf558c81d941757c1ebaa37d3f4f19a2a3))

### Documentation

- **e2e:** record journey 56 coverage ([57e0ba0](https://github.com/iblai/os/commit/57e0ba00d0a8b172dbd9f694adc580f0a3875e58))

### Tests

- **e2e:** add journey 56 for chat history export toggle ([78614c6](https://github.com/iblai/os/commit/78614c68bd91edeab3f7261ff8f71f2dc353a263))
- **e2e:** add journey 57 for embed-mode chat-selection sidebar guard ([ae995a6](https://github.com/iblai/os/commit/ae995a610dc2dcb359f8fbe014618432d564309b))
- **e2e:** fix flaky Export-gate assertions in journey 57 ([609aac1](https://github.com/iblai/os/commit/609aac1cf6bdb83b83dfbe7bc6f0264f55cc8169))

## [0.92.3](https://github.com/iblai/os/compare/v0.92.2...v0.92.3) (2026-07-07)

### Bug Fixes

- **app:** foreground main window before navigating on popup return ([f1a8aa5](https://github.com/iblai/os/commit/f1a8aa5f88726b3a68e2235f69a332c5fcaa775b))

## [0.92.2](https://github.com/iblai/os/compare/v0.92.1...v0.92.2) (2026-07-07)

### Bug Fixes

- **mentor:** hide admin-only settings when an admin previews as a student ([3233caa](https://github.com/iblai/os/commit/3233caa7d7e7395d676532981eb3b3fd3c8c22c3))
- **mentor:** hide the agent fork action in student mode ([b2dfe48](https://github.com/iblai/os/commit/b2dfe485065d4eae7eddb960ef564ed103bf811a))
- **mentor:** rebuild the segment list when the effective user type changes ([fde3f7a](https://github.com/iblai/os/commit/fde3f7a585f15a7944873212c3a6b79ce0aeebb1))
- **tests:** remove "/dm", this is already expected from the env variable ([1d60663](https://github.com/iblai/os/commit/1d606630abfab93fc8b52b11b0df13ac41fd90d7))

### Chores

- **deps:** bump @iblai/iblai-js to 1.20.21 ([26167a5](https://github.com/iblai/os/commit/26167a51098555e36d153d18426c1e7d94238c72))

### Documentation

- **e2e:** record journey 56 in coverage ([22a22da](https://github.com/iblai/os/commit/22a22da5e1807ca57a35ef0ccf21934a64980101))

### Tests

- **e2e:** cover navbar agent-dropdown visibility across user/admin mode ([bf93c4d](https://github.com/iblai/os/commit/bf93c4d241e5fd6c036e9212c108d29c338ecc2e))
- **mentor:** align useUserType mocks with the new userType return ([cbbc49e](https://github.com/iblai/os/commit/cbbc49e252a766e92cb201ff459a1bdde1da8eb1))

## [0.92.1](https://github.com/iblai/os/compare/v0.92.0...v0.92.1) (2026-07-07)

### Bug Fixes

- **app:** hard-navigate the main window on in-app popup return ([a6f76b2](https://github.com/iblai/os/commit/a6f76b20cd1e8c536b4ae5b0d430aa931bf12e33))

## [0.92.0](https://github.com/iblai/os/compare/v0.91.2...v0.92.0) (2026-07-06)

### Features

- **app:** route open_external_url to an in-app popup by URL pattern ([6f07027](https://github.com/iblai/os/commit/6f07027d28bfba31422845dcccfee63bd85844b8)), closes [#311](https://github.com/iblai/os/issues/311)

## [0.91.2](https://github.com/iblai/os/compare/v0.91.1...v0.91.2) (2026-07-06)

### Bug Fixes

- **app:** register open_external_url command on desktop ([cc1b010](https://github.com/iblai/os/commit/cc1b0106096a57766b44ea2c62c8e82019ca0a15))

## [0.91.1](https://github.com/iblai/os/compare/v0.91.0...v0.91.1) (2026-07-06)

### Chores

- bumped iblai-js version to 1.22.4 ([f2a9c3c](https://github.com/iblai/os/commit/f2a9c3c479555a0144da4303dec637b94bfc5abc))
- bumped iblai-js version to 1.22.4 > test coverage ([6d28bd4](https://github.com/iblai/os/commit/6d28bd4f80fee0c05ff7c5a98486b6c82cf9c043))

## [0.91.0](https://github.com/iblai/os/compare/v0.90.4...v0.91.0) (2026-07-06)

### Features

- gradebook display gated behind env flag ([4dbfc4f](https://github.com/iblai/os/commit/4dbfc4fec558a5a5413e97dbe90c65ab938a3750))
- gradebook display gated behind env flag > pnpm lock update ([a902f77](https://github.com/iblai/os/commit/a902f772f2efd943ba4ea485de8919f3c14cd59a))
- gradebook display gated behind env flag > test coverage ([5ce33a2](https://github.com/iblai/os/commit/5ce33a29138a2efc40e1095da437f7d4a908495b))
- gradebook display gated behind env flag > test coverage ([277f300](https://github.com/iblai/os/commit/277f300921f5aff6687e00456c1dc1fe2241cb16))
- **mentor:** sync forkable_with_training_data with enable-copies toggle ([60d71f7](https://github.com/iblai/os/commit/60d71f7910f3ee889e22de04e08103aa9e3fb557))

### Bug Fixes

- **sentry:** skip sourcemap generation when there's no auth token ([c76f5b1](https://github.com/iblai/os/commit/c76f5b158bb98c13504fae23fda79893d581fbda)), closes [298/#303](https://github.com/298/os/issues/303)

### Chores

- normalize CHANGELOG formatting ([cbe4f6e](https://github.com/iblai/os/commit/cbe4f6e08521533ce06c8db9bb9ad3d6f5d33b35))

### Tests

- **e2e:** align profile management journey with nested tabs ([2596cd4](https://github.com/iblai/os/commit/2596cd45d19367be71eb333f1678cd4d0cdbde81))
- **e2e:** match renamed Privacy profile tab in chat-privacy PO ([8a9a75d](https://github.com/iblai/os/commit/8a9a75ddca8868a6d16c28bf283414143cd1edf9))
- **e2e:** scope profile tab lookups to the profile nav ([4fff5aa](https://github.com/iblai/os/commit/4fff5aa613793e53b4b2e5b58f3b98625e6063c4))
- **e2e:** scope the schedule-retraining dialog by name ([d0cb1d3](https://github.com/iblai/os/commit/d0cb1d36753bd3c12d1593b13cb17c192785e4eb))

## [0.90.4](https://github.com/iblai/os/compare/v0.90.3...v0.90.4) (2026-07-03)

### Chores

- **sentry:** delete source maps after uploading them to Sentry ([700a37d](https://github.com/iblai/os/commit/700a37d311bf8dabb34713083c0fd5883efefc36))

## [0.90.3](https://github.com/iblai/os/compare/v0.90.2...v0.90.3) (2026-07-03)

### CI

- PR image build timeout + drop dead SENTRY_AUTH_TOKEN reference ([3d530e1](https://github.com/iblai/os/commit/3d530e17ae6a78416a68ad530628ebc5ff696995))

## [0.90.2](https://github.com/iblai/os/compare/v0.90.1...v0.90.2) (2026-07-03)

### Bug Fixes

- **tauri:** trust https://\*.ibl.ai origin in capabilities ([0c0d469](https://github.com/iblai/os/commit/0c0d4691a9d0cc8479aae620c90dbda204095f04))
- **tauri:** trust https://\*.ibl.ai origin in capabilities ([8f53622](https://github.com/iblai/os/commit/8f536224279e5e07d824dc7dd52f8b9477643a8e))

## [0.90.1](https://github.com/iblai/os/compare/v0.90.0...v0.90.1) (2026-07-03)

### Bug Fixes

- **tauri:** grant ACL permission for allow_in_app_purchase command ([fee75a2](https://github.com/iblai/os/commit/fee75a24b52afe4477889a01928bdf230691a708))

### CI

- push release image to iblai-os-spa (replaces iblai-mentor-spa-pro) ([d1bf12f](https://github.com/iblai/os/commit/d1bf12ff7565d0f01a1fd3dfbd03c8bd20503f6a))

## [0.90.0](https://github.com/iblai/os/compare/v0.89.1...v0.90.0) (2026-07-03)

### Features

- in-app-purchase hook implemented ([396a006](https://github.com/iblai/os/commit/396a0060d03a485b66fc73c181e45a7c7ba65e80))
- in-app-purchase hook implemented ([d5386e0](https://github.com/iblai/os/commit/d5386e04aa8164ea31b0a056cc136c97a486f413))
- in-app-purchase hook implemented > test coverage ([73cfd1c](https://github.com/iblai/os/commit/73cfd1cd527404a0dbeb1e4decf5aea64ee1a524))

## [0.89.1](https://github.com/iblai/os/compare/v0.89.0...v0.89.1) (2026-07-02)

### Bug Fixes

- **i18n:** gate language-preference sync on edX JWT and mount inside AuthProvider ([a1829f9](https://github.com/iblai/os/commit/a1829f9db2b69428c2cb45d72bd4c209d5b0ffe7))

## [0.89.0](https://github.com/iblai/os/compare/v0.88.3...v0.89.0) (2026-07-02)

### Features

- **tauri:** add allow_in_app_purchase command gated by build-time env ([1a1ddeb](https://github.com/iblai/os/commit/1a1ddebc5475ad80bb4cd19ea60d539248ac7701))

### Tests

- **e2e:** wait for streaming before re-navigating in prompt-injection TC3 ([31b4edd](https://github.com/iblai/os/commit/31b4edd43968f25781982b6828ed6c06485000bc))

## [0.88.3](https://github.com/iblai/os/compare/v0.88.2...v0.88.3) (2026-07-01)

### Chores

- **deps:** bump @iblai/iblai-js to 1.20.17 ([d73e457](https://github.com/iblai/os/commit/d73e457953415a97c9aaf8d0cafe0bf97da895ca))

## [0.88.2](https://github.com/iblai/os/compare/v0.88.1...v0.88.2) (2026-06-30)

### Bug Fixes

- **mentor:** respect RBAC on Verbose Reasoning toggle ([c6583a2](https://github.com/iblai/os/commit/c6583a2c3acb09257e3757728a4914b3046e5b06))

## [0.88.1](https://github.com/iblai/os/compare/v0.88.0...v0.88.1) (2026-06-30)

### Bug Fixes

- **mentor:** only stop generation on chat switch when one is active ([250a951](https://github.com/iblai/os/commit/250a951b7cbd763c070c006cc8a9db997bfa1370))

## [0.88.0](https://github.com/iblai/os/compare/v0.87.3...v0.88.0) (2026-06-30)

### Features

- playwright test for stripe checkout URL ([f26d672](https://github.com/iblai/os/commit/f26d672d505c2169425dc0e17dbb2916084cc4e9))
- playwright test for stripe checkout URL ([f63c09a](https://github.com/iblai/os/commit/f63c09a395bae65bf5eae43dc3ddb6709dcb0177))
- playwright test for stripe checkout URL > coverage json & md updated ([27aa6da](https://github.com/iblai/os/commit/27aa6da24c6effe3d6ae352c87da59591867a95d))
- playwright test for stripe checkout URL > fixme on follow up test ([66cbfd5](https://github.com/iblai/os/commit/66cbfd5c25362a98bb985bd58b54777f6b9682a9))

### Bug Fixes

- journey 36> Copy Mentor playwright issue fixed ([ef946b6](https://github.com/iblai/os/commit/ef946b6b4b18f6e67a5f25cd56115802af6333be))

## [0.87.3](https://github.com/iblai/os/compare/v0.87.2...v0.87.3) (2026-06-30)

## [0.87.2](https://github.com/iblai/os/compare/v0.87.1...v0.87.2) (2026-06-30)

### Bug Fixes

- **deps:** patch vitest, dompurify, and @opentelemetry/core vulnerabilities ([4e30df7](https://github.com/iblai/os/commit/4e30df7e7c70e16fea703f66cd06120cd8dd9549))

### CI

- add dependency vulnerability scanning to the PR pipeline ([9c3b7b6](https://github.com/iblai/os/commit/9c3b7b645976455b1ad1f0112493b18535a8b862))

## [0.87.1](https://github.com/iblai/os/compare/v0.87.0...v0.87.1) (2026-06-30)

### Bug Fixes

- **e2e-test:** fixing e2e test for journey 20 for nested dialouge ([efc873c](https://github.com/iblai/os/commit/efc873c410913ac4ef4db42478a234bbb8a8d06c))
- **e2e-test:** fixing voice chat tests to have dedicated mentor to perform tests ([1cccc44](https://github.com/iblai/os/commit/1cccc448fbade330d5c46cf723ebb1668610ec99))
- **e2e-test:** more fixes for journey 20 ([e845aca](https://github.com/iblai/os/commit/e845acab21dbb31cce2d228d89a5408a23977dab))
- **mentor:** unify explore agents section onto ai-search endpoint ([e929083](https://github.com/iblai/os/commit/e929083c7583012c0ac74e484fa901889ae6db12))

### Chores

- **format:** apply prettier to drifted files ([630bc8c](https://github.com/iblai/os/commit/630bc8c0f320db285864ffbda1b5bea7e71e4863))
- **mentorai:** version bump for iblai-js ([a4034b3](https://github.com/iblai/os/commit/a4034b3f1496295b1056959fa4dcb4cc899be75d))

### Tests

- **mentor:** update explore agents tests for unified endpoint ([ca48859](https://github.com/iblai/os/commit/ca48859d4a54cacbf1db760b4c533a01418f3dd8))

## [0.87.0](https://github.com/iblai/os/compare/v0.86.0...v0.87.0) (2026-06-27)

### Features

- **mentor:** add Optimize Page Context Tokens embed toggle ([cc250bb](https://github.com/iblai/os/commit/cc250bb5cfc9281848d117c064775ec6e10c4515))

### Bug Fixes

- **mentor:** match Advanced CSS/JS tooltip styling to the rest ([31aa961](https://github.com/iblai/os/commit/31aa96130c67e8716eb0e699cefb2c7ae5b6a97f))
- test journey-20 ([59e5994](https://github.com/iblai/os/commit/59e5994df46f45c62f7c81e717b1d058f9a51707))

### Chores

- bump iblai sdk to 1.20.12 ([17da0c2](https://github.com/iblai/os/commit/17da0c2b82c8a1039cef1a6906a96ecc02fb6f21))
- replace yalc web-containers override with published 1.10.10 ([48e222b](https://github.com/iblai/os/commit/48e222bb0e94d93f025c8c6dc2bfd9ca6dbef2fb))

### Documentation

- **e2e:** record emb-10 coverage for Optimize Page Context Tokens ([4f6d1f3](https://github.com/iblai/os/commit/4f6d1f3d5c5e62736f21b6107426497b664bfb09))

### Tests

- **e2e:** align Enhanced RAG locators with shipped "Enhanced document retrieval" label ([3fea850](https://github.com/iblai/os/commit/3fea85065ab0ded90d67b26ef5531d432319b91e))
- **e2e:** cover embed Optimize Page Context Tokens toggle ([aab2fe3](https://github.com/iblai/os/commit/aab2fe35c32a6c82d8d0303858ba8ad32a26a46a))
- **e2e:** match Add Resources modal by accessible name to avoid strict-mode race ([fb2c486](https://github.com/iblai/os/commit/fb2c48613db9fe2612d6f9483c1ad4a77af57d13))
- **e2e:** park emb-10 Optimize Page Context Tokens as fixme ([8b8c6ab](https://github.com/iblai/os/commit/8b8c6abc066bdcc6f51c685a049913a22f750749))
- **mentor:** cover Optimize Page Context Tokens toggle ([bac9a0a](https://github.com/iblai/os/commit/bac9a0a76f27984da2a0f336fb3b3add4bf74fa1))

## [0.86.0](https://github.com/iblai/os/compare/v0.85.0...v0.86.0) (2026-06-26)

### Features

- text to speech endpoint now streamable ([0dbb773](https://github.com/iblai/os/commit/0dbb77353e417cfb0c07227deec0e9c7fa8c0ced))
- text to speech endpoint now streamable ([5039df8](https://github.com/iblai/os/commit/5039df8262e27c01bc5da82f711551411fe1ac32))
- text to speech endpoint now streamable ([7106acd](https://github.com/iblai/os/commit/7106acd82cdcb88e6793ac9036677ea4d1726686))
- text to speech endpoint now streamable > test coverage ([72ccd50](https://github.com/iblai/os/commit/72ccd50907249fcc4b5c4234dc29d7e0c79382c7))

## [0.85.0](https://github.com/iblai/os/compare/v0.84.3...v0.85.0) (2026-06-26)

### Features

- test coverage from uncovered files ([04a8460](https://github.com/iblai/os/commit/04a84607c17ebcce9423f4834b47b56a9686e035))
- user phone support now behind env flag ([b2c57c6](https://github.com/iblai/os/commit/b2c57c641db8752beb544b4d02dbd86893f73710))
- user phone support now behind env flag > test coverage ([0136bf0](https://github.com/iblai/os/commit/0136bf0c44d0e48e3fd1e01bbae87cdff2f39e6b))
- user phone support now behind env flag > test coverage ([8fac079](https://github.com/iblai/os/commit/8fac0795c355d215b3d4179359f5945519a5beaa))

### Chores

- bumper iblai-js to 1.20.11 ([7f1e887](https://github.com/iblai/os/commit/7f1e887d8ede874b52d0e93fea92d978783ea8ac))
- rebase against main ([2acedb3](https://github.com/iblai/os/commit/2acedb3c0af9872409000f50b1631b17ccdcc901))

## [0.84.3](https://github.com/iblai/os/compare/v0.84.2...v0.84.3) (2026-06-25)

### Bug Fixes

- **docker:** copy pnpm-workspace.yaml in e2e image so frozen install sees overrides ([172edb2](https://github.com/iblai/os/commit/172edb2a3f2c76f4d97a19b55edcc9981e490269))

## [0.84.2](https://github.com/iblai/os/compare/v0.84.1...v0.84.2) (2026-06-25)

### Bug Fixes

- **docker:** copy pnpm-workspace.yaml so frozen install sees overrides ([4d0b38e](https://github.com/iblai/os/commit/4d0b38e412f73397e7dcf72c323da0f477cc9b7c))

## [0.84.1](https://github.com/iblai/os/compare/v0.84.0...v0.84.1) (2026-06-25)

### Bug Fixes

- **i18n:** force dynamic rendering so cookie-based locale doesn't break build ([9b6d332](https://github.com/iblai/os/commit/9b6d332d89d58f61cc4f73939983f4ab0a0db03a))

## [0.84.0](https://github.com/iblai/os/compare/v0.83.0...v0.84.0) (2026-06-25)

### Features

- **extensions:** add Chrome side-panel extension hosting <agent-ai> ([1467aa1](https://github.com/iblai/os/commit/1467aa10ebf15aa943f14652920bf47b0d6386ee))
- **i18n:** internationalize the app with next-intl ([646f891](https://github.com/iblai/os/commit/646f891bf54b50bb3196351d06cfb24cee16c205))

### Bug Fixes

- **deps:** drop obsolete .yalc web-containers override; use published SDK ([f9e493b](https://github.com/iblai/os/commit/f9e493b45da709db4681efb3774cae85d4943940))

## [0.83.0](https://github.com/iblai/os/compare/v0.82.1...v0.83.0) (2026-06-25)

### Features

- add dataset curator viewer role on access tab ([c892565](https://github.com/iblai/os/commit/c892565ff592e3660edf0c66cdfe4cc94d8024af))
- add dataset curator viewer role on access tab > test coverage ([213a72e](https://github.com/iblai/os/commit/213a72e06739072b9b0eeab5162e4dbf8ac74e6f))
- add dataset curator viewer role on access tab > test coverage ([be3f0de](https://github.com/iblai/os/commit/be3f0de3094f8d1357a016b59983d2fd5f94527d))
- add dataset curator viewer role on access tab > test coverage ([494c3ed](https://github.com/iblai/os/commit/494c3edce92853b2006b5a6e4df4e6407b6a3dce))

### Bug Fixes

- failing playwright test fix ([aab5693](https://github.com/iblai/os/commit/aab569378c29db2cdcfba151d85e20407d8957e8))
- **mentor:** load agent picker from ai-search endpoint ([b855fbe](https://github.com/iblai/os/commit/b855fbe7805cd5f8d302ee3e00344f09138f13f5))

### Chores

- **deps:** bump @iblai/iblai-js to 1.20.11 ([ee29c03](https://github.com/iblai/os/commit/ee29c03048049aa5cea1056d750b1ce1b330d01d))

### Tests

- **e2e:** widen project agent-card wait for slow agent loads ([7c3ac05](https://github.com/iblai/os/commit/7c3ac05fdb243622fafba7797db463d21dce9037))
- **mentor:** cover ai-search agent picker hook and grid ([79de6cd](https://github.com/iblai/os/commit/79de6cd028202a105c62ecc7ef9628b6f0e596e8))

## [0.82.1](https://github.com/iblai/os/compare/v0.82.0...v0.82.1) (2026-06-24)

### Bug Fixes

- **chat:** split thought-process steps on bold delimiters ([318d713](https://github.com/iblai/os/commit/318d7136bbc32a1e9cf0f0ecb8ddad98412c8bab))
- **settings:** use "Enable …" wording for three capability toggles ([c0dd67d](https://github.com/iblai/os/commit/c0dd67d9501dd7b1e556d3a483769550425a0917))

### Tests

- **chat:** cover thought-process step splitting ([c6e22a0](https://github.com/iblai/os/commit/c6e22a044837c637dd89ec3b39f47e779c96306f))
- **e2e:** update selectors and coverage for "Enable …" toggle labels ([3abcb74](https://github.com/iblai/os/commit/3abcb740f3f89f5e95b1717919d686f3bb16219e))

## [0.82.0](https://github.com/iblai/os/compare/v0.81.1...v0.82.0) (2026-06-24)

### Features

- add DMG release for macos ([ea335d4](https://github.com/iblai/os/commit/ea335d4b806ebdf7d3c8df9bc0df9fb8d91a8570))

### Chores

- remove auto generated files ([2ffcfec](https://github.com/iblai/os/commit/2ffcfec29958de62a1bd006e06f49a21558d605e))

## [0.81.1](https://github.com/iblai/os/compare/v0.81.0...v0.81.1) (2026-06-24)

### Bug Fixes

- playwright tests issues fixed ([081da29](https://github.com/iblai/os/commit/081da2989c6edfad486ddc5f07a2159df9d04ce9))
- playwright tests issues fixed > test coverage ([36e3acb](https://github.com/iblai/os/commit/36e3acb40b4202dcc27590c5be124c130e01b430))

## [0.81.0](https://github.com/iblai/os/compare/v0.80.2...v0.81.0) (2026-06-24)

### Features

- add fallbacks for program installations ([9dbc61d](https://github.com/iblai/os/commit/9dbc61d11addb4ac79edbde1db4852192c730f8f))
- add ghostos support ([440d7f6](https://github.com/iblai/os/commit/440d7f67ed0c0c82eacc1325fc4a73fafd36d3f3))
- add repoll for model manager installation status ([0bb8023](https://github.com/iblai/os/commit/0bb8023239eef080df688ece9e7311c1d5f350c6))
- add usable memory (ram/vram) checks ([0257a3a](https://github.com/iblai/os/commit/0257a3aa694d8aa21c1c8aa72d408e0cbd63f00e))
- **app:** rewrite custom-scheme deep links to app URL in webview ([e6e016a](https://github.com/iblai/os/commit/e6e016af8d7280cdc23e7a4fb21d27a0c8e58d3e))
- update tauri backend with new ollama functions ([b7357f9](https://github.com/iblai/os/commit/b7357f9a7290a134d9a7aad277969f8934604e01))

### Bug Fixes

- add permission for get_system_memory ([7a1c707](https://github.com/iblai/os/commit/7a1c7076aa00b24746561cda6988de72a0645133))
- **config:** treat empty-string env values as unset so paste threshold defaults correctly; harden flaky e2e specs ([798bd57](https://github.com/iblai/os/commit/798bd57c39a2ca3242edd5e0c44cc26d92c023a2))
- more stable usable memory detection ([7fc286d](https://github.com/iblai/os/commit/7fc286df74d4c709dc1a8baf1f2bfe7663acd24c))

### Chores

- update deps ([7471fd6](https://github.com/iblai/os/commit/7471fd66c880bb41680805b1a5ed9d80159a2448))
- update iblai-js number to npm release ([a25205d](https://github.com/iblai/os/commit/a25205dc9dfe65944df5e1d0afeaeca3d7f96726))
- update lockfile ([c881204](https://github.com/iblai/os/commit/c881204fa6bc9be7fe1a16a2036c14ae2c16fd7d))

## [0.80.2](https://github.com/iblai/os/compare/v0.80.1...v0.80.2) (2026-06-22)

### Chores

- **env:** wire NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY into runtime env ([485d4ea](https://github.com/iblai/os/commit/485d4ea47a36b1a6acdcae6cfe8efadd7900b77b))

## [0.80.1](https://github.com/iblai/os/compare/v0.80.0...v0.80.1) (2026-06-22)

### Bug Fixes

- **projects:** block navigation into agentless projects ([59e965f](https://github.com/iblai/os/commit/59e965fdd234ceaee3a800bc090477fe9ccde2c3))
- **projects:** redirect to projects list when mentorId is missing ([5c0a663](https://github.com/iblai/os/commit/5c0a6636741dde248534af11a3da8de3e80bddb7))

## [0.80.0](https://github.com/iblai/os/compare/v0.79.0...v0.80.0) (2026-06-21)

### Features

- **chat:** paginate chat history with infinite scroll-up ([1741f49](https://github.com/iblai/os/commit/1741f494c6f7118c66cf9629a3e359ba501f3d47))

### Chores

- **deps:** bump @iblai/iblai-js to 1.20.5 ([d6c8a47](https://github.com/iblai/os/commit/d6c8a47b20ccad629c5e537b0c4005ace5ca4053))

### Tests

- **e2e:** match tasks-tab description by stable prefix ([4f4925e](https://github.com/iblai/os/commit/4f4925ec7ffcffb0a66b70b4667d21a5c21401fe))

## [0.79.0](https://github.com/iblai/os/compare/v0.78.1...v0.79.0) (2026-06-21)

### Features

- **chat:** add attachment-chip test id ([ffcb585](https://github.com/iblai/os/commit/ffcb585f9f9423911928a8a2c79093d1ff9076be))
- **chat:** add clipboard file extraction helper ([25a5404](https://github.com/iblai/os/commit/25a5404fa01de6e747164938ad37404f01c5ee64))
- **chat:** convert pasted text and files into uploads ([bdbe1fe](https://github.com/iblai/os/commit/bdbe1fef74f3feff33657f3d40a3febb9c854b87))
- **chat:** show full mime type on attachment chips ([3f8bead](https://github.com/iblai/os/commit/3f8bead3817567c9e0d4c120f269799f0e8b369f))
- **config:** add NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY env var ([2c3b9ef](https://github.com/iblai/os/commit/2c3b9ef3e279a012445672a77a21afd4736de673))

### Chores

- **env:** document NEXT_PUBLIC_MAXIMUM_CHARACTER_SIZE_TO_COPY ([8603f93](https://github.com/iblai/os/commit/8603f933c5c0165686d017035583001ac06722f2))

### Tests

- **chat:** cover file attachments list component ([d342beb](https://github.com/iblai/os/commit/d342beba45b7e0f2ecb35b3298c80185995965b5))
- **e2e:** cover chat paste-to-attachment journey ([dc13b5a](https://github.com/iblai/os/commit/dc13b5a33bdd8ccb7ee5b0f4be2c19e257d566d3)), closes [#1993](https://github.com/iblai/os/issues/1993)

## [0.78.1](https://github.com/iblai/os/compare/v0.78.0...v0.78.1) (2026-06-20)

### Bug Fixes

- **mentor:** restore recent chats refetch after first AI response ([187d5b3](https://github.com/iblai/os/commit/187d5b39a3b736a383bab02dc8ad50bef718f5cd))

### Chores

- **format:** prettier sweep of pre-existing drift ([13f3e04](https://github.com/iblai/os/commit/13f3e04cbcd508468a51b2cfe2b23172fdb202f7))
- **mentor:** remove orphaned recent/pinned message components ([46a299e](https://github.com/iblai/os/commit/46a299e14f1b2824b67c0177f54f638d4ac94cf8))

### Tests

- **e2e:** cover recent chats refresh after first AI response ([5ee610b](https://github.com/iblai/os/commit/5ee610b48956cb3ba043fb08b2e2940d0407498c))
- **e2e:** gate prompt-injection TC3 on streaming completion ([b0d5ed3](https://github.com/iblai/os/commit/b0d5ed36075da3f26a7af6f1b4cb29c88b976cc2))
- **mentor:** cover recent chats first-response refetch effect ([ecd41bd](https://github.com/iblai/os/commit/ecd41bdfe75c31c1394520baa7d7b389ba844b0a))

## [0.78.0](https://github.com/iblai/os/compare/v0.77.0...v0.78.0) (2026-06-19)

### Features

- **chat:** add ReasoningSection and ToolCallIndicator to AIMessageBubble ([fe5b6c5](https://github.com/iblai/os/commit/fe5b6c559a2514c5ca8cbe406193a47cc034c361))
- **chat:** add ReasoningSection component with auto-open/collapse behavior and corresponding tests ([42428a5](https://github.com/iblai/os/commit/42428a5c0ed9d6c8d941978a8988f52f67e0cc57))
- **chat:** add streaming reasoning and tool call selectors to Chat component with tests ([b5d6fb1](https://github.com/iblai/os/commit/b5d6fb15b779fd3e38b1ac385ae6ae398379b359))
- **chat:** add ToolCallIndicator component and corresponding tests for rendering tool calls ([bec8377](https://github.com/iblai/os/commit/bec8377dbb6989f7dd68684f28ce66afc82f1a8a))
- **chat:** add utility functions for tool call handling and corresponding tests ([7942fa6](https://github.com/iblai/os/commit/7942fa6f4ba48c0e7246928cab1a725763baba8f))
- **chat:** enhance ChatMessages component to support streaming reasoning and tool calls ([72d408f](https://github.com/iblai/os/commit/72d408ffb444f2a1b212cdcef62bb92af36ebba7))
- **chat:** extract reasoning content and tool calls from additional_kwargs in AppSidebar with tests ([447454a](https://github.com/iblai/os/commit/447454a0bec64285e48d4d4007b6380cdf63a19e))
- **chat:** gate reasoning + tool-call UI on Verbose Reasoning toggle ([def67d4](https://github.com/iblai/os/commit/def67d4924dff4a2c86f186272b9900a5901db6d))
- **chat:** implement ToolCallItem component with collapsible details and add corresponding tests ([a591ae4](https://github.com/iblai/os/commit/a591ae464f96451d866f3f3e6d7d623c05a2e1ec))
- **chat:** integrate ReasoningSection and ToolCallIndicator into AIMessageBubble with tests ([6e106e4](https://github.com/iblai/os/commit/6e106e488d0f0ca209a05010f22f0aee798b522d))
- **lint:** add lint-on-save script for automatic formatting and type checking of JS/TS files ([be06f74](https://github.com/iblai/os/commit/be06f741fb43105631797a7486c33e498e8b9d9b))
- **mentor:** add reasoning visibility toggle to agent settings tab ([b25519b](https://github.com/iblai/os/commit/b25519b2d1e609f022eba642bd188ba142f5b698))
- **mentor:** add the dedicated Projects page route ([33235c8](https://github.com/iblai/os/commit/33235c871b5b5349309bfe0c8c82ac6b0824e712))

### Bug Fixes

- **auth:** remove invalid hasNonExpiredAuthToken prop from AuthProvider ([c5647f9](https://github.com/iblai/os/commit/c5647f90e7211788c2a63738c237cdf98ea4c4e1))
- **chat:** hide AI message action toolbar while the message is streaming ([871ca7e](https://github.com/iblai/os/commit/871ca7efcafecb4e57bfe41da8ba96ee08166a87))
- **chat:** keep loading placeholder from showing while a response is already streaming ([a4b7847](https://github.com/iblai/os/commit/a4b784740deea73947d7b2d14e8e2255b2b22ac9))
- **chat:** show stop-streaming tooltip on hover only ([868dacd](https://github.com/iblai/os/commit/868dacd9154d6adbd8f23b91c2e39ee9d262fa51))
- **chat:** stop streaming indicator and restore toolbar after response completes ([dc216c4](https://github.com/iblai/os/commit/dc216c42312cc758aeaf91cffd366484a223ca8f))
- **chat:** suppress empty AI bubble when verbose reasoning is off ([40786c5](https://github.com/iblai/os/commit/40786c50c351a2a82238e901225e3ad1ffe86365))
- **chat:** update ToolCallIndicator to count unique tools used and adjust related tests ([90c272d](https://github.com/iblai/os/commit/90c272d5e5b959b97d4cae81e8f116ddda9e4cb9))
- **chore:** remove `learning` text from explore ([cdff754](https://github.com/iblai/os/commit/cdff754b16419c409b9de9de57bf75dc77f48801))
- **chore:** simplify marketing copy in ExplorePageContent and update test ([a1ffc8a](https://github.com/iblai/os/commit/a1ffc8aac6035a0bd85d931086ab303ebab233ee))
- **e2e:** reach projects index via My Projects and match New Chat in either rail state ([2e6d5b5](https://github.com/iblai/os/commit/2e6d5b51b3078330594b464392c851e99227318a))
- **e2e:** reload before asserting the chat Prompts button in user mode ([0c79b22](https://github.com/iblai/os/commit/0c79b2212a78c5825e2752a6cf8f6602c9662e86))
- **e2e:** use a non-disposable email for the sign-up journey ([1f59dc4](https://github.com/iblai/os/commit/1f59dc49a514e98e268c63afebe82c8b560f73fd))
- **mentor:** navigate to Explore from the No Agent Selected modal ([37a9c39](https://github.com/iblai/os/commit/37a9c398db5304625fa6f39465b8f1f0f375779b))

### Refactors

- **chat:** simplify ReasoningSection auto-open logic and enhance collapsible details and tests ([674425c](https://github.com/iblai/os/commit/674425c501158d4c902438742bb1b4bea3fc7189))
- **mentor:** rename "Show Reasoning" label to "Verbose Reasoning" ([6d83812](https://github.com/iblai/os/commit/6d838120317f9cdbc6a55974533a02cd5d3ffc63))
- **mentor:** replace the projects sidebar dropdown with a nav button ([578230c](https://github.com/iblai/os/commit/578230c5b5cf3a473884a31ea69e5647eef56719))
- **mentor:** source the projects UI from the SDK ([5c02208](https://github.com/iblai/os/commit/5c02208b7401e8055d37c5e2d7d831b376cf95a6))

### Chores

- **claude:** add configuration for lint-on-save hook to automate code formatting and type checking ([760b858](https://github.com/iblai/os/commit/760b85835fd3afb2210e19af27e4d03769e6e7f4))
- **deps:** upgrade @iblai/iblai-js to 1.17.9 ([e1e4658](https://github.com/iblai/os/commit/e1e465889e86ecdea9a671e269c513913ce4ee54))
- **e2e:** map no-mentor-selected-modal and welcome-chat-new to journey 26 ([25656e4](https://github.com/iblai/os/commit/25656e43e5bb47741b77d216a785a3ccefba1dd8))
- remove accidentally-committed .claude/agent-memory ([3d01e55](https://github.com/iblai/os/commit/3d01e557dea17bf5a7c43fabe9361b36083c30ba))
- **security:** fix code review issues suggested ([836d8eb](https://github.com/iblai/os/commit/836d8eb9426e5115418e463db5f35a7c3ec2f742))
- **tests:** fix selector query in claw sandbox playwright tests ([7fee41a](https://github.com/iblai/os/commit/7fee41aecb681e0c635c7319da0ad48d848abb1a))

### Styles

- **chat:** adjust spacing and padding in ToolCallIndicator for improved layout ([816bad9](https://github.com/iblai/os/commit/816bad949473dc51a8fb6ad3d6db043fdf902bd5))
- **chat:** refine spacing in ToolCallIndicator for better visual consistency ([5f7fe33](https://github.com/iblai/os/commit/5f7fe3306340ab9a6645a16e0033ffa87304988f))

### Tests

- **chat:** update Tool Call Indicator tests to reflect new behavior and unique tool count ([b151fbd](https://github.com/iblai/os/commit/b151fbda2645b95b3a0ba3e1e5471b1e5b59e8dc))
- **e2e:** cover the dedicated Projects page (journey 26) ([0cbed13](https://github.com/iblai/os/commit/0cbed135edd29edac635e764773f9098b20eafd9))
- **e2e:** fix journey 46 streaming tests ([8c620f6](https://github.com/iblai/os/commit/8c620f6d8a725ff4c2a197c451d9cf23e719288d))
- **e2e:** harden journey 47 tool-call assertions for live LLM ([782f49a](https://github.com/iblai/os/commit/782f49ae8afaa03fbd47d042de223e7f5b8d8dcf))
- **e2e:** renumber tool-call journey 47 -> 52 to resolve collision ([c58fa25](https://github.com/iblai/os/commit/c58fa25daadbcd7c7acf7b5ae9e88baddfd56a8b))
- **e2e:** revert chat textarea locator to role+name ([ecb2683](https://github.com/iblai/os/commit/ecb268301b26686bf2535388c3182a09aad31e99)), closes [#chat-input-textarea](https://github.com/iblai/os/issues/chat-input-textarea)
- **e2e:** use stable id locator for chat textarea ([29007d1](https://github.com/iblai/os/commit/29007d14d07e611996946646ebfca19e2a4aa029)), closes [#chat-input-textarea](https://github.com/iblai/os/issues/chat-input-textarea)

## [0.77.0](https://github.com/iblai/os/compare/v0.76.0...v0.77.0) (2026-06-19)

### Features

- **mentor:** add prompt caching toggle to agent settings ([2c90236](https://github.com/iblai/os/commit/2c9023664f6be4818787f3a33773f08e6cae8167))

### Chores

- **tests:** add playwright tests for prompt caching ([29cf427](https://github.com/iblai/os/commit/29cf42769b53bc26f12ddaabbafccd32452c9ddb))

## [0.76.0](https://github.com/iblai/os/compare/v0.75.17...v0.76.0) (2026-06-19)

### Features

- **mentor:** adding private mode for temprary chat ([4f1d5c3](https://github.com/iblai/os/commit/4f1d5c307e1d610f5c5c266388afc5d883b37b0b))
- **mentor:** fix for privacy and settings tab categorized ([0fed802](https://github.com/iblai/os/commit/0fed8025cba229db335af8dfa9d0f97ef3e34319))

### Bug Fixes

- **e2e:** fixing e2e failed tests ([53aea03](https://github.com/iblai/os/commit/53aea03f5187fa660adfde280fa710799141ef95))
- **e2e:** fixing e2e tests for private chat and privacy ([33346dd](https://github.com/iblai/os/commit/33346dd66be5b8deec321f6fb2de7698ae0253f1))
- **e2e:** fixing flaky tests for journey 44 and 45 ([4bca2e1](https://github.com/iblai/os/commit/4bca2e115d943e3516d0b4cf43248cac8ce2c20c))
- **e2e:** fixing privacy tab flaky tests ([a0ed517](https://github.com/iblai/os/commit/a0ed5178cf5abc34455436abc4aa361011715ee1))
- **mentor:** add private mode for embed and smaller screens ([6b9b314](https://github.com/iblai/os/commit/6b9b314da5989aa9b2fc3589a5293381782101f7))
- **mentor:** adding fix for the comments and coverage fixes ([1d7dc0d](https://github.com/iblai/os/commit/1d7dc0d2a88b4965d29d552d0aca6b9f26500d88))
- **mentor:** adding fix the e2e tests ([f601161](https://github.com/iblai/os/commit/f601161e29d1a3d1ed9632a3d48878302466b9ff))
- **mentor:** adding playwright test changes ([ad225b8](https://github.com/iblai/os/commit/ad225b85aa9a16c1f01a24db013c73672acd23a1))
- **mentor:** e2e test fixes and real time toggle for private mode ([8293874](https://github.com/iblai/os/commit/829387409e1df199040ffb0007e6f7a136a254f1))
- **mentor:** fixing pnpm-lock file ([5fc6f94](https://github.com/iblai/os/commit/5fc6f94ea84a4254a98dcbd50832c1bcbc2b1d56))
- **mentor:** more fix for the extra comments ([7bdc193](https://github.com/iblai/os/commit/7bdc1932d1b3649cc4ebe257361eb67a9d41e2f6))
- **mentor:** pattern fixes for settings ([59f48c8](https://github.com/iblai/os/commit/59f48c884be8341a228ffc0ec5af1384abd1bc77))
- **mentor:** privacy toggle moved to settings ([3181ca4](https://github.com/iblai/os/commit/3181ca4e7cb4ca2ab203ce3d74b4dec82dc8f501))

## [0.75.17](https://github.com/iblai/os/compare/v0.75.16...v0.75.17) (2026-06-18)

### Bug Fixes

- **embed:** remove redundant auth-redirect from embed snippet ([6a464d7](https://github.com/iblai/os/commit/6a464d76fd7b9bbeb48f7a09cea598bd6740d34a))

## [0.75.16](https://github.com/iblai/os/compare/v0.75.15...v0.75.16) (2026-06-18)

### Bug Fixes

- **chat:** keep keyboard focus on the message textarea while chatting ([b720bbe](https://github.com/iblai/os/commit/b720bbec495d1ee8151faf1d17cd258c7123a677))

### Refactors

- **chat:** stop moving focus to stop/copy buttons during streaming ([3361bef](https://github.com/iblai/os/commit/3361befa607a93744b506d47c199f404bc79cb1a)), closes [WCAG-#576](https://github.com/iblai/WCAG-/issues/576)

### Chores

- **ci:** normalize quote style in reusable workflows ([5c3fc32](https://github.com/iblai/os/commit/5c3fc32916b1a193e11fa11b8023514882b94d55))

### Tests

- **e2e:** cover textarea focus retention in journey 29 ([#1904](https://github.com/iblai/os/issues/1904)) ([f5009a3](https://github.com/iblai/os/commit/f5009a34088d3ec3b138cda0559fc741ad73141c)), closes [WCAG-#576](https://github.com/iblai/WCAG-/issues/576) [#576](https://github.com/iblai/os/issues/576)

## [0.75.15](https://github.com/iblai/os/compare/v0.75.14...v0.75.15) (2026-06-18)

### Bug Fixes

- mentor db id payload passed to reports endpoints ([f2d29f3](https://github.com/iblai/os/commit/f2d29f356964cfb49687ab6e524817e3972265a9))
- mentor db id payload passed to reports endpoints > test coverage ([e8dba0c](https://github.com/iblai/os/commit/e8dba0cfad7164a226a6ffe7530d5598bd005663))

## [0.75.14](https://github.com/iblai/os/compare/v0.75.13...v0.75.14) (2026-06-18)

### Bug Fixes

- **e2e:** journey 14 anon admin gate clicks Analytics leaf, not the group ([6fd68ac](https://github.com/iblai/os/commit/6fd68ac81812906aa21a50632f6f362b04928b2e))
- **mentor:** hide Add Resource button without documents create permission ([8a8f259](https://github.com/iblai/os/commit/8a8f259bbd4b7d267d9f8c3d80cf2540d092c45d))
- **mentor:** render a single Edit Agent modal so its Close isn't intercepted ([738b583](https://github.com/iblai/os/commit/738b583c26a9361a6a20aa71e72076ca542a5f32))

### Tests

- **mentor:** cover RBAC gating of Add Resource button ([235c322](https://github.com/iblai/os/commit/235c3221a8cb35c0b7db42570b598cc01b27d10c))

## [0.75.13](https://github.com/iblai/os/compare/v0.75.12...v0.75.13) (2026-06-17)

### Bug Fixes

- **ci:** copy patches/ before pnpm install in app + e2e Dockerfiles ([0422bc1](https://github.com/iblai/os/commit/0422bc13d57de361c2e7f26dd7b5f464b2b6dbc6))

## [0.75.12](https://github.com/iblai/os/compare/v0.75.11...v0.75.12) (2026-06-17)

### Bug Fixes

- **deps:** patch google-drive-picker to drop hardcoded drive.readonly scope ([e4e8698](https://github.com/iblai/os/commit/e4e8698e1e4b75eaca8fa62213b8859de468c01d))

### Tests

- **hooks:** guard google-drive-picker scope patch against regression ([2b76489](https://github.com/iblai/os/commit/2b76489101fa9664bf1ec82eb23851c2dba89082))

### CI

- add .dockerignore to keep docs/agent/VCS files out of the build ([3702d52](https://github.com/iblai/os/commit/3702d5240db74fbb47688b70a1ed7596af3f99aa))

## [0.75.11](https://github.com/iblai/os/compare/v0.75.10...v0.75.11) (2026-06-17)

### Bug Fixes

- repair CLAUDE.md symlink (stray newline in target broke the SPA build) ([5c06f03](https://github.com/iblai/os/commit/5c06f0311fa1736641861cd2f953c170abff85de))

## [0.75.10](https://github.com/iblai/os/compare/v0.75.9...v0.75.10) (2026-06-17)

### Chores

- **msix:** bump AppxManifest version to 1.1.20.0 ([ff846f1](https://github.com/iblai/os/commit/ff846f1d8fe9a903d6ca2c701250f7bf409093c2))

## [0.75.9](https://github.com/iblai/os/compare/v0.75.8...v0.75.9) (2026-06-16)

### Bug Fixes

- **ci:** pin coverage-bot to claude-sonnet-4-6 ([0148c32](https://github.com/iblai/os/commit/0148c324b294864c849bf5f0a988f6ebbe10441b))
- **msix:** correct Store package identity name to ibl.ai.ibl.ai ([4f73626](https://github.com/iblai/os/commit/4f736267defda500464c0ddebd6c5dadff36048f))

## [0.75.8](https://github.com/iblai/os/compare/v0.75.7...v0.75.8) (2026-06-16)

### Bug Fixes

- **mentor:** genericize explore page heading copy ([a9f47d2](https://github.com/iblai/os/commit/a9f47d291aca38048cb631ebdff9047c736524d2))

### Tests

- **e2e:** update stale explore heading comments ([730c04b](https://github.com/iblai/os/commit/730c04b8db81c0ffa43a2542e00715f2a25032e3))

## [0.75.7](https://github.com/iblai/os/compare/v0.75.6...v0.75.7) (2026-06-16)

### Bug Fixes

- **mentor:** rename 'Student Success' tools category and reword canvas reading-level prompts ([ae9f787](https://github.com/iblai/os/commit/ae9f78796eee2a51c90a23997c5677c60b6cbaec))
- **mentor:** replace 'Students' visibility label and default prompt copy with 'Users' ([54fdcf5](https://github.com/iblai/os/commit/54fdcf5dac2314e0eda00c230cde141e5ccccb66))
- **mentor:** shorten navbar model-selector tooltip to 'Select Model' ([1a2df4c](https://github.com/iblai/os/commit/1a2df4c83db10603facce9326695c49ac5714239))

### Chores

- normalize CHANGELOG formatting via prettier ([abbedcd](https://github.com/iblai/os/commit/abbedcd90223c8f2dccd252edeb202502228dea5))

### Tests

- **e2e:** map canvas-controls to canvas journey; exclude dead tools-section ([48e89e7](https://github.com/iblai/os/commit/48e89e7835508ca742f38850107178037b9258bd))
- **e2e:** update prompt visibility page-object label Students→Users ([e88b8d1](https://github.com/iblai/os/commit/e88b8d173491f8e2f30d0697040e22567303af9a))
- **mentor:** update unit tests for Students→Users rename ([2f351e5](https://github.com/iblai/os/commit/2f351e59fea93fdb622299197370bc65ade57ad5))

## [0.75.6](https://github.com/iblai/os/compare/v0.75.5...v0.75.6) (2026-06-16)

### Bug Fixes

- **mentor:** scroll history user-search list inside dialog ([41a22df](https://github.com/iblai/os/commit/41a22dfc0eb3c242c145c3d68a2b9c09506cfb1f))

### Tests

- **history-tab:** add unit coverage for HistoryTab ([b4c3173](https://github.com/iblai/os/commit/b4c31734a095c22bd4e433599163a451ff11751b))

## [0.75.5](https://github.com/iblai/os/compare/v0.75.4...v0.75.5) (2026-06-16)

### Bug Fixes

- **android:** route iblai-mentor:// SSO deep link back into the app ([d472ad4](https://github.com/iblai/os/commit/d472ad49f009e4346812665c0930c10f7576c377))

### Refactors

- **tenant-switch:** consume cross-tab tenant switch from the SDK ([367da66](https://github.com/iblai/os/commit/367da6672f03cf55ee977263b8138434f25e95e7))

## [0.75.4](https://github.com/iblai/os/compare/v0.75.3...v0.75.4) (2026-06-15)

### Bug Fixes

- support phone number defaults even when env not set ([31205a5](https://github.com/iblai/os/commit/31205a546bb1c35eb16b2ea8b503db0795062969))

## [0.75.3](https://github.com/iblai/os/compare/v0.75.2...v0.75.3) (2026-06-14)

### Bug Fixes

- **chat:** dedupe newChat and stopChatGenerating event listeners ([1bd448f](https://github.com/iblai/os/commit/1bd448fc618c627f841340ef2f75a185d60005bb))

### Chores

- normalize CHANGELOG bullet formatting via prettier ([d19a255](https://github.com/iblai/os/commit/d19a255f2fa23d5d3880dfa73e19647d87b85741))

### Tests

- **chat:** cover single newChat/stopChatGenerating listener registration ([0b0b973](https://github.com/iblai/os/commit/0b0b9737ad97c889d3363ef97d02474af7ae5cb2))
- **e2e:** add parked New Chat single-session regression guard ([#1002](https://github.com/iblai/os/issues/1002)) ([7352c21](https://github.com/iblai/os/commit/7352c213b108edbd259d6c0fa536dd4da538c785))

## [0.75.2](https://github.com/iblai/os/compare/v0.75.1...v0.75.2) (2026-06-14)

### Bug Fixes

- **workflows:** drop "and learning experiences" from page subheading ([3c2d021](https://github.com/iblai/os/commit/3c2d021bdbb5ddad578f9677817ed6d16db2798e))

### Chores

- normalize CHANGELOG bullet style to prettier ([148cb25](https://github.com/iblai/os/commit/148cb254f282d3370d6255728fef31045528412e))

### Tests

- **e2e:** assert workflows subheading with exact match ([43a7cc0](https://github.com/iblai/os/commit/43a7cc06c9230feb9dd405b1af294a1a083680a4))

## [0.75.1](https://github.com/iblai/os/compare/v0.75.0...v0.75.1) (2026-06-13)

## [0.75.0](https://github.com/iblai/os/compare/v0.74.4...v0.75.0) (2026-06-12)

### Features

- bumped iblai-js to 1.18.1 ([ab1e3f7](https://github.com/iblai/os/commit/ab1e3f7c8c9b063963d96789e8e4bb79590a9408))
- **mentor:** adding tasks for edit mentor, unit and playwright tests ([9687dc1](https://github.com/iblai/os/commit/9687dc163c6f38ab0d7a44e2b1904151fc31d196))
- **mentorai:** adding version bump for iblai-js ([01d3879](https://github.com/iblai/os/commit/01d3879bc4ac8b4f487aeb97031ec8fe5420d96a))

### Bug Fixes

- **e2e:** adding more playwright tests for task tab ([1ab2118](https://github.com/iblai/os/commit/1ab2118a49b86f674e0c16858561d28f67d26554))
- **mentor:** adding fix for the pnpm-lock ([030bfec](https://github.com/iblai/os/commit/030bfec8fb1539a099bc1e49865b45a91ddd87b2))
- **mentor:** adding fix for the task test ([dc06129](https://github.com/iblai/os/commit/dc06129aefc959d2e66b15064caaf5fc7bd90bfa))
- **mentor:** fix for the tasks tab ([50ec103](https://github.com/iblai/os/commit/50ec103424ab255d4818bd9f4009539d06a86b22))
- **mentor:** pnpm-lock changes ([9edd14a](https://github.com/iblai/os/commit/9edd14acabda4bb82fc95ab12c5e00b41e9f6771))

### Chores

- **mentor:** version bump for iblai-js ([d7247b7](https://github.com/iblai/os/commit/d7247b7e437fe601875b297e79c6580b0709723d))

## [0.74.4]

- bumped iblai-js version to 1.17.25

## [0.74.3](https://github.com/iblai/os/pull/244)

## [0.74.2](https://github.com/iblai/os/pull/235)

## [0.74.1](https://github.com/iblai/os/pull/235)

## [0.74.0](https://github.com/iblai/os/compare/v0.73.8...v0.74.0) (2026-06-09)

### Features

- **sidebar:** enlarge and center the platform logo in the header ([b9055cc](https://github.com/iblai/os/commit/b9055cc5fa3e96597593cdcfefcfcd977bcddd59))

### Bug Fixes

- **mentor:** adding fixes for the sidebar ([5ee8df5](https://github.com/iblai/os/commit/5ee8df5d5f28cf37b9dac2a835386820371eb9d9))
- **mentor:** fixes for the sidebar ([f5540c3](https://github.com/iblai/os/commit/f5540c34a0085c8739736e75752d7bc7d8ac7a18))
- **mentor:** fixing unit test ([d19dd18](https://github.com/iblai/os/commit/d19dd18d2c92298976260678a8b162f66f1a4e6f))
- **mentor:** load selected chat messages when switching chats from the sidebar ([d72a52b](https://github.com/iblai/os/commit/d72a52b0f754f1099f5ae8e459f7b39108e90c90))
- **mentor:** sidebar fixes for the embed, advertising agent and anonymous tenat ([4a9f2c3](https://github.com/iblai/os/commit/4a9f2c326464a4926386bc58a91262143711792a))

## [0.73.8](https://github.com/iblai/os/compare/v0.73.7...v0.73.8) (2026-06-08)

### Chores

- bump iblai-js to 1.17.19 ([fb3da86](https://github.com/iblai/os/commit/fb3da86d95a28198a0ca9ca952bf580a8807c498))

### CI

- skip PR workflows for external pull requests ([29aca2e](https://github.com/iblai/os/commit/29aca2e6e8fa57ab68ea9183b5d8f05d41125cb8))

## [0.73.7](https://github.com/iblai/os/compare/v0.73.6...v0.73.7) (2026-06-08)

### CI

- run summary job on github-hosted runner ([bf89f2c](https://github.com/iblai/os/commit/bf89f2ccc271013a9b5a571532eb8a3dcff576d5))

## [0.73.6](https://github.com/iblai/os/compare/v0.73.5...v0.73.6) (2026-06-08)

### Documentation

- **readme:** add Testing section — run E2E with `make e2e-ui` ([72c26aa](https://github.com/iblai/os/commit/72c26aab4b117fdb8fce6243ce64c4a942d63337))

## [0.73.5](https://github.com/iblai/os/compare/v0.73.4...v0.73.5) (2026-06-08)

### Bug Fixes

- **deploy:** pin outputFileTracingRoot so standalone builds stay un-nested ([535fdde](https://github.com/iblai/os/commit/535fdde8f1e52f58e0833cc9ace0f5728030cd52))

### Chores

- remove idle workflow_dispatch-only workflows ([fb9b9d7](https://github.com/iblai/os/commit/fb9b9d74a2aa036780375a348f47beeebd688224))

## [0.73.4](https://github.com/iblai/os/compare/v0.73.3...v0.73.4) (2026-06-08)

### Chores

- remove stale workflows that have not run successfully in months ([9cf8114](https://github.com/iblai/os/commit/9cf8114e83d8401855293164a65132f45dbd1f51))

## [0.73.3](https://github.com/iblai/os/compare/v0.73.2...v0.73.3) (2026-06-08)

### Documentation

- update demo link to YouTube playlist ([49f4ece](https://github.com/iblai/os/commit/49f4ecec7c2d36279cfc55d892c969d856c91bd8))

## [0.73.2](https://github.com/iblai/os/compare/v0.73.1...v0.73.2) (2026-06-07)

### Chores

- add iblai-mentor scheme to redirectToAuthSpa from sdk ([49bea52](https://github.com/iblai/os/commit/49bea520dd98487d361f36f85989191e6a79214f))

## [0.73.1](https://github.com/iblai/os/compare/v0.73.0...v0.73.1) (2026-06-05)

### Documentation

- update YouTube demo video link and hyperlink label ([458b66d](https://github.com/iblai/os/commit/458b66d4552ad885a8eda74326785afbacbc1bf4))

## [0.73.0](https://github.com/iblai/os/compare/v0.72.1...v0.73.0) (2026-06-05)

### Features

- add /setup skill for guided tenant configuration ([26641e1](https://github.com/iblai/os/commit/26641e1265905547d9bb6cc0019e3c3583f636ee))

### Chores

- add NEXT_PUBLIC_TENANT to .env.example, fix demo alt text ([2606b4b](https://github.com/iblai/os/commit/2606b4ba85128d8f4ca32298d57bc248873e607e))
- bump iblai-js to 1.17.17 ([157cb24](https://github.com/iblai/os/commit/157cb24a07423839d25cc670de7a6519d90fdbba))
- bump Tauri version to 1.1.19 ([c0e20bd](https://github.com/iblai/os/commit/c0e20bdef96beaef0e3935352176b3d9e13774ea))

### Documentation

- add cross-platform availability section to README ([9eaa79e](https://github.com/iblai/os/commit/9eaa79efb02df3e1a361fe5cee127d3d000a34ef))
- add MIT LICENSE file ([9f79cf1](https://github.com/iblai/os/commit/9f79cf1485719637985c024501306791eff0e810))
- add product screenshots to README ([8a2ce4b](https://github.com/iblai/os/commit/8a2ce4bbd65291f3be6706cdd0c68d170d12c8ed))
- add YouTube demo link to README header ([b7dbadd](https://github.com/iblai/os/commit/b7dbadd0e2b7386ca8717c39088f0068f6905e99))
- merge enterprise section into features in README ([d5daab0](https://github.com/iblai/os/commit/d5daab07435d4d6c4ee889c4d86f3f707a4bbaba))
- move screenshots section below Available On ([59e5a2c](https://github.com/iblai/os/commit/59e5a2c94ad24c477c46ac9ef6d2245f902cacdc))
- remove Desktop & Mobile badge ([b2f6fa1](https://github.com/iblai/os/commit/b2f6fa1cc9620cce071a70516e1c427f778ccc06))
- rename Option B to Enterprise Deployment ([ab66b8e](https://github.com/iblai/os/commit/ab66b8ea9c89e355920e136947583ed040f0db0d))
- replace YouTube badge with video thumbnail preview ([e064dd7](https://github.com/iblai/os/commit/e064dd7727720d5be0d227645c4e9b331ea3cc33))
- revamp deployment section and update README badges ([bc21ba7](https://github.com/iblai/os/commit/bc21ba72e94a99a256be2cdbf7e8c5f88478a7ec))
- revamp README to be marketing-focused, move developer content to docs/ ([a5565e2](https://github.com/iblai/os/commit/a5565e23abdc5a6b9a2308c70d119f2060fdc55f))
- simplify tenant configuration to single env var ([579752a](https://github.com/iblai/os/commit/579752a3de60de3d323bf2e66277bddceccfc41c))
- update Enterprise Deployment with contact and infra CLI info ([24a8b78](https://github.com/iblai/os/commit/24a8b78605d95932c7d70036c6c3715784261be9))

## [0.72.1](https://github.com/iblai/os/compare/v0.72.0...v0.72.1) (2026-06-05)

### Bug Fixes

- **e2e:** adding e2e tests for the agent popup fix ([ba84938](https://github.com/iblai/os/commit/ba84938a2def096f414529bcab93c2c68cfa0606))
- **e2e:** my agents test fix ([dba69fc](https://github.com/iblai/os/commit/dba69fc9d87ac76a6c4bb9b8f0646599f6f54fcb))
- **mentor:** e2e fixes ([d4c2e92](https://github.com/iblai/os/commit/d4c2e92b5466e688e147617cc5bf3c87a24fb77b))

## [0.72.0](https://github.com/iblai/os/compare/v0.71.1...v0.72.0) (2026-06-04)

### Features

- **mentor:** sidebar, agent settings layout changes ([3bc2762](https://github.com/iblai/os/commit/3bc276244face45d4dd5db2668c4a4bbba3a20c6))

### Bug Fixes

- **e2e:** fix for the e2e tests ([3733d96](https://github.com/iblai/os/commit/3733d967e2c3093a4e8df10041cb42ba8dc6fa05))
- **e2e:** fix the explore page test failiures ([ecf8a27](https://github.com/iblai/os/commit/ecf8a27a7711b08326aac17afe58daebbd39a55c))
- **e2e:** fixing coverage.json for missing components ([c63ca0e](https://github.com/iblai/os/commit/c63ca0eb7794fbe57b9e28d518e726f045f4757e))
- **e2e:** fixing for the e2e tests ([d44cc81](https://github.com/iblai/os/commit/d44cc8160fa2e7e86b1884a9e797d4c5d7555dbf))
- **e2e:** fixing for the e2e tests ([08965fd](https://github.com/iblai/os/commit/08965fd81c7dcd2782e438df218c972f03fa5309))
- **e2e:** more fixes for the tests ([8a40c32](https://github.com/iblai/os/commit/8a40c321f77c2ba446c92fa5a96459ca1d7f0e0a))
- **e2e:** more fixes for the tests ([3104d2e](https://github.com/iblai/os/commit/3104d2e352201a8281421b708dc51c703bcce161))
- **mentor:** adding app-sidebar test ([0e5f654](https://github.com/iblai/os/commit/0e5f65411086e8bc433dc0d04983e6dbb76a72d8))
- **mentor:** adding app-sidebar test ([deaa14c](https://github.com/iblai/os/commit/deaa14ce048be7433f1e8b302dc3a586e011ffb9))
- **mentor:** adding data state ([9a1a7fb](https://github.com/iblai/os/commit/9a1a7fb5da3d61c8980e1e884db798ad5a98a5dd))
- **mentor:** adding unit tests coverage ([740a2d3](https://github.com/iblai/os/commit/740a2d34cb95ea23fc1c7b767596c85f8c96f7ac))
- **mentor:** coverage fixes ([606508b](https://github.com/iblai/os/commit/606508b445a7eb04c0601d726cae1a87f69327ff))
- **mentor:** fix for the excel ([d49413a](https://github.com/iblai/os/commit/d49413a0510e86b0d8b2e59549556103869bc765))
- **mentor:** fix for the packages ([420ae98](https://github.com/iblai/os/commit/420ae981689dd3cbc3ea643ed7a6b2ce682b3ee5))
- **mentor:** fix for the settings tab unit tests ([c4a6d50](https://github.com/iblai/os/commit/c4a6d50dfdcbfd827b11ff92ec35802e5085340f))
- **mentor:** fixes for the e2e tests and tabs for agent settings ([276df4e](https://github.com/iblai/os/commit/276df4e304d92dce95dc33a39fa60026edb6347f))
- **mentor:** fixing for the tabs inconsistant height ([d1f3535](https://github.com/iblai/os/commit/d1f35359596c634e835e010eafa0df5b9305b8db))
- **mentor:** type check issue fix ([87d9277](https://github.com/iblai/os/commit/87d9277e018b2354604b99b1d3c2dd5e39a24c15))
- **mentor:** unit test coverage ([d8a0555](https://github.com/iblai/os/commit/d8a05551ad4f4ce29be8943c875eb23f7579e20a))
- **mentor:** unit test fixes for providers ([44336a5](https://github.com/iblai/os/commit/44336a58ae0a0001f5c3508384edda09fee9c0cc))

## [0.71.1](https://github.com/iblai/os/compare/v0.71.0...v0.71.1) (2026-06-03)

### Bug Fixes

- **deps:** bump axios >=1.16.0 and minimatch's brace-expansion to 2.0.3 ([5a9b63f](https://github.com/iblai/os/commit/5a9b63f2f18774e1b47fa57a0f762961bc71976a))

### Chores

- change agentAI -> OS ([ec6cc3c](https://github.com/iblai/os/commit/ec6cc3c0a3a07ec2ce5fad28397c7668c9e79470))
- change IBL.ai to ibl.ai ([df48cc5](https://github.com/iblai/os/commit/df48cc5f518785d45abb2b5374b91a30dfda4488))
- update app name in AGENTS.md ([0bc8a6e](https://github.com/iblai/os/commit/0bc8a6e4fd54c0921d20f26ac5f5830256f24c88))
- update documentation ([d802e80](https://github.com/iblai/os/commit/d802e802227135715d19097a5a08d80771d83614))

## [0.71.0](https://github.com/iblai/os/compare/v0.70.1...v0.71.0) (2026-06-02)

### Features

- **embed-tab:** add Save button to persist embed settings ([9d684bb](https://github.com/iblai/os/commit/9d684bb012cf649a434edeb32b1e1e376cab7563))

### Bug Fixes

- **chat-input:** collapse inside tool buttons to dropdown below 800px ([c392b5d](https://github.com/iblai/os/commit/c392b5d3f710cbfca98b66de78e5ab52ebf576d4))

### Refactors

- **embed-tab:** export validateCss and validateJavaScript ([6f2505f](https://github.com/iblai/os/commit/6f2505f4b5ec651aa79cac8e5a2723548f469f68))
- **settings-tab:** pin Save/Copy/Delete to fixed footer ([e8793fb](https://github.com/iblai/os/commit/e8793fb8f56a19d5fc0e451d65632145c098b9a9))

### Chores

- **embed:** remove save button in embed tab ([0353fd3](https://github.com/iblai/os/commit/0353fd329d3393d153fa8939e479e1d2de66dfa2))
- **tests:** fixed failing unit tests ([3796795](https://github.com/iblai/os/commit/37967955e86e63b402928bbaf197cc5de1b0c965))
- **tests:** improve test coverage to 95% ([bd20761](https://github.com/iblai/os/commit/bd20761e401a6637220f175afd2ae2af3209b5a3))

### Tests

- **embed-tab,settings-tab:** raise coverage to >=95% ([dbdcac3](https://github.com/iblai/os/commit/dbdcac307adfd94acb785a3ba65d0690f1aa138b))

## [0.70.1](https://github.com/iblai/agentai/compare/v0.70.0...v0.70.1) (2026-06-01)

### Chores

- bump iblai-js to 1.17.3 ([a5fc5b7](https://github.com/iblai/agentai/commit/a5fc5b712c52d41cc4c36835d26dc573d3327704))
- migrate default URLs from iblai.org to iblai.app and bump Tauri to 1.1.18 ([3993417](https://github.com/iblai/agentai/commit/3993417eeb54e32ed1506fd35e33280c0bd434d4))

## [0.70.0](https://github.com/iblai/agentai/compare/v0.69.1...v0.70.0) (2026-05-29)

### Features

- **embed:** add Show Catalogue toggle to the embed tab ([4b11211](https://github.com/iblai/agentai/commit/4b11211f0934cb321b5a631262a1d2908be6ebed)), closes [#1775](https://github.com/iblai/agentai/issues/1775)
- **logo:** gate sidebar logo navigation on show_catalogue in embed mode ([6acac52](https://github.com/iblai/agentai/commit/6acac5202ef0f3a7a7d27fb6bdab41bb4a69c345)), closes [#1775](https://github.com/iblai/agentai/issues/1775)

### Styles

- **changelog:** normalize list bullets via prettier ([1be68ab](https://github.com/iblai/agentai/commit/1be68abe0db31a5e617ef3a582066c42bc7461a8))

### Tests

- **e2e:** cover Show Catalogue toggle and embed logo gating ([e46fc47](https://github.com/iblai/agentai/commit/e46fc470edae759c9621982c3e2e463419807a27)), closes [#1775](https://github.com/iblai/agentai/issues/1775)

## [0.69.1](https://github.com/iblai/agentai/compare/v0.69.0...v0.69.1) (2026-05-29)

### Refactors

- **auth:** replace local redirectToAuthSpa with SDK wrapper from @iblai/iblai-js ([a03798d](https://github.com/iblai/agentai/commit/a03798d243c587f131dfbad95cf073205a950ca3))

### Chores

- adds android build schema ([cd0c703](https://github.com/iblai/agentai/commit/cd0c703c938eafc379ca6ff7f7e3a8f7d3de2f94))

## [0.69.0](https://github.com/iblai/agentai/compare/v0.68.0...v0.69.0) (2026-05-28)

### Features

- iblai-js bump to 1.15.0 ([cb5ca30](https://github.com/iblai/agentai/commit/cb5ca303faae6127ecd563ae22303dd77878650a))

## [0.68.0](https://github.com/iblai/agentai/compare/v0.67.12...v0.68.0) (2026-05-28)

### Features

- autoplay ai message by voice event completed ([4b95ac8](https://github.com/iblai/agentai/commit/4b95ac851fbbde4bce1eb0e55609c167869f45b7))
- autoplay ai message by voice event completed ([42b9b42](https://github.com/iblai/agentai/commit/42b9b4253685f56e3d8644c9c9b39f1841640b58))
- autoplay ai message by voice event completed > pnpm lock update ([4c84ec6](https://github.com/iblai/agentai/commit/4c84ec609b8a62fcfbcfd04c3a745daeba04e15e))
- autoplay ai message by voice event completed > test coverage ([eb4ec87](https://github.com/iblai/agentai/commit/eb4ec8743c5e71dbf410d1c35d90e813bc1ed044))
- autoplay ai message by voice event completed > test coverage issue fixed ([d778c29](https://github.com/iblai/agentai/commit/d778c296c384c9ab029b97caea8733fce893f542))
- autoplay ai message by voice event on progress ([b892590](https://github.com/iblai/agentai/commit/b8925902cb9205eeff7fd2ae5ac9e0f2508ac505))
- autoplay ai message by voice event on progress ([5f783ff](https://github.com/iblai/agentai/commit/5f783ff05b8fa3c1020db728c73b301d0cf01f7f))
- autoplay ai message by voice event on progress ([eac7a9f](https://github.com/iblai/agentai/commit/eac7a9f45198d0957b75eeadf468e83eafc446db))

## [0.67.12](https://github.com/iblai/agentai/compare/v0.67.11...v0.67.12) (2026-05-28)

### Bug Fixes

- **deps:** drop brace-expansion override that broke coverage tooling ([5b5f5a8](https://github.com/iblai/agentai/commit/5b5f5a8ebca40b4a84eebb8e9e6a7870464f09d5))
- **mentor:** tighten nav-bar credit/notification/profile spacing ([bd1e44c](https://github.com/iblai/agentai/commit/bd1e44c5095696675514b1d70e256aa37d35ba9b))
- **mentor:** update Agent AI banner copy and docs link ([277ff84](https://github.com/iblai/agentai/commit/277ff842822265cc60f4af00d41dc35e1e7750c5))

### Chores

- **deps:** update pnpm-lock.yaml file ([db85752](https://github.com/iblai/agentai/commit/db85752e41b1af9103f6e1287e54b462abf18e89))

### Tests

- **mentor:** lock app-banner default fallbacks ([e6bda14](https://github.com/iblai/agentai/commit/e6bda14072b310c4062c17ca113a2341763f0298))

## [0.67.11](https://github.com/iblai/agentai/compare/v0.67.10...v0.67.11) (2026-05-27)

### Bug Fixes

- **ci:** allow skipped E2E tests to pass summary job ([07894e4](https://github.com/iblai/agentai/commit/07894e4ae46816e84b3ad60beb492dd428d6d854))

## [0.67.10](https://github.com/iblai/agentai/compare/v0.67.9...v0.67.10) (2026-05-27)

### Chores

- bump iblai-js to 1.12.1, update macOS entitlements and Tauri version ([7882a36](https://github.com/iblai/agentai/commit/7882a364bb7dc4ed250380c848d31d37bccdfed1))

## [0.67.9](https://github.com/iblai/agentai/compare/v0.67.8...v0.67.9) (2026-05-26)

### Bug Fixes

- **ci:** update PR Validation status when E2E tests complete ([3f03342](https://github.com/iblai/agentai/commit/3f033426613b7ed33ee06f38eed0c2738311408d))

## [0.67.8](https://github.com/iblai/agentai/compare/v0.67.7...v0.67.8) (2026-05-25)

### Documentation

- rename mentorAI to agentAI in README ([4370d2b](https://github.com/iblai/agentai/commit/4370d2b36a9fb22c85fbb3c966ca8f6a46f26f46))

## [0.67.7](https://github.com/iblai/mentorai/compare/v0.67.6...v0.67.7) (2026-05-25)

### Refactors

- remove external pricing modal and hook ([8de6f66](https://github.com/iblai/mentorai/commit/8de6f6622bc11961bd2582cfd472f9660a147576))

## [0.67.6](https://github.com/iblai/mentorai/compare/v0.67.5...v0.67.6) (2026-05-25)

### Bug Fixes

- **security:** restrict postMessage target origins ([5c10b3c](https://github.com/iblai/mentorai/commit/5c10b3c16b0870cb5343f68fd1df536c0d56c1cc)), closes [#72](https://github.com/iblai/mentorai/issues/72)

## [0.67.5](https://github.com/iblai/mentorai/compare/v0.67.4...v0.67.5) (2026-05-25)

### Bug Fixes

- **deps:** pin qs to >=6.15.2 to fix DoS (CVE-2026-8723) ([38d71a8](https://github.com/iblai/mentorai/commit/38d71a8f8e1e9e30949ed4fe94b2b71fa85fc038))
- **deps:** pin uuid to ^11.1.1 to fix buffer bounds check (CVE-2026-41907) ([23bc69a](https://github.com/iblai/mentorai/commit/23bc69a4e81af828901622d25b0e40dab91908b2))
- **deps:** replace xlsx with write-excel-file to fix prototype pollution ([5bc1702](https://github.com/iblai/mentorai/commit/5bc1702cb29c20674083d69518981d7b83544450)), closes [iblai/iblai-platform#1455](https://github.com/iblai/iblai-platform/issues/1455)
- **deps:** update glib version to v0.20.0 ([46c74d2](https://github.com/iblai/mentorai/commit/46c74d26b16affbbc35f98609514b235830a5374))

### Refactors

- extract shared exportMessagesToXlsx helper ([3e91403](https://github.com/iblai/mentorai/commit/3e9140318840ecd4148b4491bbc216cabebd20c6))

## [0.67.4](https://github.com/iblai/mentorai/compare/v0.67.3...v0.67.4) (2026-05-25)

### Bug Fixes

- **security:** loop HTML tag stripping in canvas-component and sidebar tests ([ed68d06](https://github.com/iblai/mentorai/commit/ed68d06051e1331b9be57cba8d4a433c1b93f7d0))

## [0.67.3](https://github.com/iblai/mentorai/compare/v0.67.2...v0.67.3) (2026-05-25)

### Bug Fixes

- **security:** sanitize redirect URL from postMessage to prevent XSS ([c9ca184](https://github.com/iblai/mentorai/commit/c9ca184d79da388af5f5692594e7c6701541efd3))

## [0.67.2](https://github.com/iblai/mentorai/compare/v0.67.1...v0.67.2) (2026-05-25)

### Bug Fixes

- **security:** loop HTML tag stripping in remaining test mocks ([8038b62](https://github.com/iblai/mentorai/commit/8038b62594c7a146afb701f5696b68c988f5fbd6)), closes [#66](https://github.com/iblai/mentorai/issues/66)

## [0.67.1](https://github.com/iblai/mentorai/compare/v0.67.0...v0.67.1) (2026-05-25)

### Bug Fixes

- **security:** loop HTML tag stripping in canvas-utils tests ([e2145a5](https://github.com/iblai/mentorai/commit/e2145a5356425b36b5cad1af095ee7d1dd97189b)), closes [#67](https://github.com/iblai/mentorai/issues/67)

## [0.67.0](https://github.com/iblai/mentorai/compare/v0.66.3...v0.67.0) (2026-05-25)

### Features

- **embed:** validate Website URL input as origin-only without trailing slash ([7e6b5d6](https://github.com/iblai/mentorai/commit/7e6b5d6838f7b2df2529f3a9aef6965140c989bf))

### Bug Fixes

- **security:** loop HTML tag stripping to prevent incomplete sanitization ([00b8820](https://github.com/iblai/mentorai/commit/00b882069379ddcd4e8e6cd59f19fcadf4075c29)), closes [#71](https://github.com/iblai/mentorai/issues/71)

### Chores

- skip coverage check for embed-tab and utils (pre-existing low coverage) ([eaa7883](https://github.com/iblai/mentorai/commit/eaa7883780686756303f84dd6a239db957070bf2))

## [0.66.3](https://github.com/iblai/mentorai/compare/v0.66.2...v0.66.3) (2026-05-25)

### Bug Fixes

- access tabs failing tests fixed ([b3b2fe6](https://github.com/iblai/mentorai/commit/b3b2fe63cd44e87b2344dede7f340b9fc2300397))
- ios restriction modal moved to sdk ([777bfba](https://github.com/iblai/mentorai/commit/777bfba73253a37b919f9f47e91c7ef23c5a8281))
- ios restriction modal moved to sdk ([de50c60](https://github.com/iblai/mentorai/commit/de50c60f073d7993436645f4254eea509784414d))
- ios restriction modal moved to sdk > istanbul coverage issues fixed ([aa9e94d](https://github.com/iblai/mentorai/commit/aa9e94d278a1df0c5ffda2d3a1559db2b9945f84))
- ios restriction modal moved to sdk > test coverage ([3aff85e](https://github.com/iblai/mentorai/commit/3aff85e623a2344c9975bd6e7fa3e1069329b871))

## [0.66.2](https://github.com/iblai/mentorai/compare/v0.66.1...v0.66.2) (2026-05-25)

### Bug Fixes

- **deps:** patch 6 follow-up Dependabot security alerts ([a6e2a90](https://github.com/iblai/mentorai/commit/a6e2a90bf623db097bd0fa0ad24d8b303a88d8fe))

## [0.66.1](https://github.com/iblai/mentorai/compare/v0.66.0...v0.66.1) (2026-05-25)

### Bug Fixes

- **auth:** ensure explicit login clicks always redirect, bypassing stale cookies ([91d9eb5](https://github.com/iblai/mentorai/commit/91d9eb536ef35330f6407eb94328c8e735fc4d58))
- **macos:** remove network.server entitlement per App Store review ([f1077d9](https://github.com/iblai/mentorai/commit/f1077d9424753a5baecd360dc29deb7275fa8cee))

## [0.66.0](https://github.com/iblai/mentorai/compare/v0.65.2...v0.66.0) (2026-05-24)

### Features

- **chat:** forward ?prompt= URL param to useAdvancedChat as initialPrompt ([07f19d8](https://github.com/iblai/mentorai/commit/07f19d821b85ef70b59d37e6ec2cb2eb1ffee313))

### Bug Fixes

- **deps:** scope brace-expansion override to majors 1 and 2 ([25e978f](https://github.com/iblai/mentorai/commit/25e978f0a63f43aabec366b87bda77196aacface))

### Reverts

- **header:** restore mentorAI_logo URL; re-apply tauri shortDescription ([ad707ba](https://github.com/iblai/mentorai/commit/ad707ba5b45b7221cffaefe860f6825ea12fb4b3))
- **tauri:** restore shortDescription "AI-powered mentoring assistant" ([1b4ef6b](https://github.com/iblai/mentorai/commit/1b4ef6b28cbae687fcc250a1142a8424968f363e))

### Chores

- **deps:** bump @iblai/iblai-js to 1.11.5 ([dd3efa7](https://github.com/iblai/mentorai/commit/dd3efa78674d2e4698f3a99da9d4a615f8d2f5f6))
- **disclaimer:** drop product noun from default disclaimer ([e59f90d](https://github.com/iblai/mentorai/commit/e59f90d27cd2762c0cae940977763ca8183e0433))
- **disclaimer:** rename MentorAI to Iblai in default disclaimer ([7dfc43e](https://github.com/iblai/mentorai/commit/7dfc43e96906fc20c376d4302da65dad72ccaec3))
- **e2e:** sync coverage summary after rebase onto main ([422c7aa](https://github.com/iblai/mentorai/commit/422c7aa688dd15f150639968a573dc39c5b96efe)), closes [1688/#190](https://github.com/1688/mentorai/issues/190)
- **ui:** rebrand remaining MentorAI references to Agent AI ([dab6493](https://github.com/iblai/mentorai/commit/dab6493aa112685dd580001b0b89f0aa8dbd80d9))

### Tests

- **chat:** add E2E journey for ?prompt= URL auto-injection ([14de559](https://github.com/iblai/mentorai/commit/14de559dd8c277cd18c7bc884a8bdba0b8342290)), closes [iblai-platform#1722](https://github.com/iblai/iblai-platform/issues/1722)
- **chat:** cover initialPrompt forwarding from searchParams ([0e13cdf](https://github.com/iblai/mentorai/commit/0e13cdf92f9af3965515c1d2708badf180373a2d))

## [0.65.2](https://github.com/iblai/mentorai/compare/v0.65.1...v0.65.2) (2026-05-20)

### Bug Fixes

- **embed:** hide Close X when chat is not iframed ([2d77d31](https://github.com/iblai/mentorai/commit/2d77d31de6b5034d4f0878b84a1f67feec854160))
- **header:** rename Learner/Instructor to User/Admin ([cf6acd7](https://github.com/iblai/mentorai/commit/cf6acd7d59ff9f5038ef026cd26d37719a3accd0))
- **mentor-settings:** unify settings-tab labels to nouns + agent tooltip wording ([1097474](https://github.com/iblai/mentorai/commit/109747478645ac13fc8bb3cf66c2e976efee43fa))

### Chores

- **e2e:** map components/header/profile-button.tsx to journey 28 ([42e97bf](https://github.com/iblai/mentorai/commit/42e97bf5687a428f2ae0ed2cffbf203c4c26716c))

### Tests

- **e2e:** update label strings + coverage for [#1688](https://github.com/iblai/mentorai/issues/1688) ([42c469a](https://github.com/iblai/mentorai/commit/42c469a7242880a165f4238a9d1b680ca3796677))
- **learner-mode-switch:** cover LearnerModeSwitch render + toggle to satisfy 95% gate ([b8617a6](https://github.com/iblai/mentorai/commit/b8617a600e14aece916ea44d23edd6900b6d6228))

## [0.65.1](https://github.com/iblai/mentorai/compare/v0.65.0...v0.65.1) (2026-05-20)

### Bug Fixes

- **deps:** patch 32 Dependabot security alerts ([33103f4](https://github.com/iblai/mentorai/commit/33103f4d55f76e28262f1b3a7ee36dc39594b13a))
- **tauri:** patch 3 Cargo security alerts ([215aeaa](https://github.com/iblai/mentorai/commit/215aeaa8049df08fe9e41268c9b4b513f296c671))

## [0.65.0](https://github.com/iblai/mentorai/compare/v0.64.3...v0.65.0) (2026-05-18)

### Features

- **mentorai:** adding privacy tab for edit mentor and playwright tests ([3804a7b](https://github.com/iblai/mentorai/commit/3804a7b27ab926d522fc383315cb9915a8d35265))

### Bug Fixes

- **mentor:** fix for the package ([1494838](https://github.com/iblai/mentorai/commit/149483806b4b0f7f9ade3d2c90d23d8007902b42))

## [0.64.3](https://github.com/iblai/mentorai/compare/v0.64.2...v0.64.3) (2026-05-14)

### Chores

- **deps:** add @iblai/agent-ai dependency ([75b245a](https://github.com/iblai/mentorai/commit/75b245a4d1e1424259ffa654ad96c3494e6b6769))

## [0.64.2](https://github.com/iblai/mentorai/compare/v0.64.1...v0.64.2) (2026-05-14)

### Bug Fixes

- hasNonExpiredAuthToken returns false when no token, bump iblai-js to 1.9.11 ([7d18371](https://github.com/iblai/mentorai/commit/7d183713b142ee269ac0a30facfbee3e67342028))

### Chores

- add logs ([2633564](https://github.com/iblai/mentorai/commit/2633564b3d70cc80ba84658318e7c7a87a56795e))
- **deps:** bump version of iblai-js to 1.9.4 ([c020649](https://github.com/iblai/mentorai/commit/c0206490249eec6acf2d121c61527c0d3092580d))
- **deps:** bump version of iblai-js to 1.9.5 ([42af9ec](https://github.com/iblai/mentorai/commit/42af9ecb3200525507dcf70ad2a2e803ae143315))
- rename app to ibl.ai, bump to 1.1.11, fix macOS entitlements ([5a7e440](https://github.com/iblai/mentorai/commit/5a7e44085effe2dc9951392d5cc943047811aa72))
- update Dockerfile to include APP_VERSION arg ([1e04517](https://github.com/iblai/mentorai/commit/1e04517673f8f5c121673838dc6bc340d1b690ae))
- update Dockerfile to include APP_VERSION arg ([51c5050](https://github.com/iblai/mentorai/commit/51c5050f38a2addb28b3f539df99efe96a48fbfe))

## [0.64.1](https://github.com/iblai/mentorai/compare/v0.64.0...v0.64.1) (2026-05-12)

### Chores

- update Dockerfile to include APP_VERSION arg ([017ed8a](https://github.com/iblai/mentorai/commit/017ed8afd5db8e7f70bc40908c23783d3f76392d))

## [0.64.0](https://github.com/iblai/mentorai/compare/v0.63.16...v0.64.0) (2026-05-11)

### Features

- **mentor:** adding open claw tabs for edit mentor ([1a417a8](https://github.com/iblai/mentorai/commit/1a417a8a7503133980b9eeef762990d28e834f9d))

### Bug Fixes

- **e2e:** adding fix for the playwright and merge issues ([13e2853](https://github.com/iblai/mentorai/commit/13e285374f02a376cec942732f29c3ef0a54c5e9))
- **e2e:** adding for the coverage ([f0409d6](https://github.com/iblai/mentorai/commit/f0409d6c6843dec1477c60d805a4e67fd7507023))
- **e2e:** better elements capture for tests ([39b2113](https://github.com/iblai/mentorai/commit/39b21137a09e3cef27662ea20bfd3836534d3002))
- **e2e:** fix for the memory tests ([8d70dca](https://github.com/iblai/mentorai/commit/8d70dcac1ac9b4b6aafef00bfd96b9a1ec1a473b))
- **e2e:** more fixes for the tests ([a0f2d61](https://github.com/iblai/mentorai/commit/a0f2d61fef2c1b036972788de23da9e3a5b50eb0))
- **e2e:** open claw test fixes ([34a745d](https://github.com/iblai/mentorai/commit/34a745d1c3a2334c91c42449f5d63ece4906ece7))
- **e2e:** test fixes for memory and open claw ([ba2ff85](https://github.com/iblai/mentorai/commit/ba2ff8558c2594a41aab0928276ca6c6f24270f1))
- **mentor:** e2e playwright test fixes for claw ([e72dfb5](https://github.com/iblai/mentorai/commit/e72dfb58e34e544026001a1dc1e910af1c7bff20))
- **mentor:** fixes for e2e and unit tests ([5315c3e](https://github.com/iblai/mentorai/commit/5315c3e67cfd875f9ff71316497efcd2e92889a1))
- **mentor:** fixes for e2e and unit tests ([e7e24dd](https://github.com/iblai/mentorai/commit/e7e24ddafb989738662e7a7cbaa12789a7b59fca))
- **mentor:** fixing imports ([7644b2f](https://github.com/iblai/mentorai/commit/7644b2f5f18869b1003e164c10c494460996017e))
- **mentor:** memory test fixes ([9404b7b](https://github.com/iblai/mentorai/commit/9404b7b359b02a16f2414897d5c4ef474fe0ba03))
- **mentor:** open claw fixes ([ffc5c96](https://github.com/iblai/mentorai/commit/ffc5c96872ad6b5118a492b0001a04a9323544ef))
- **mentor:** package version fixes ([8b0b745](https://github.com/iblai/mentorai/commit/8b0b745ba507db0e9dc55725aa12766faa84d237))
- **mentor:** remove yalc package ([1acb196](https://github.com/iblai/mentorai/commit/1acb19653a71aa5fa32c0e360651585ee644590e))
- **mentor:** reverting prepush hook ([030152e](https://github.com/iblai/mentorai/commit/030152e0058448e0a6430722b0f16519fb8fb087))
- **mentor:** udpates for open claw and playwright tests ([b5f95a2](https://github.com/iblai/mentorai/commit/b5f95a2bcb8c70e6457661be344d8006348033e2))
- replace yalc @iblai/iblai-js with registry version 1.1.9 ([1c92772](https://github.com/iblai/mentorai/commit/1c92772fbcbb1b616a5261ef143cd670bec0c766))
- skip version.tsx from unit test coverage check (pure JSX, not instrumentable) ([478e82c](https://github.com/iblai/mentorai/commit/478e82c943ecff42a9595333d08c02b7194f2f5e))

### Chores

- **deps:** bump iblai-js to 1.9.3 ([2fc5648](https://github.com/iblai/mentorai/commit/2fc5648f1e93bd0d7eb4a11ef1a093e786a49e2f))
- drop redundant claw mock entries from tests not exercising claw ([ee8516e](https://github.com/iblai/mentorai/commit/ee8516e9cc73273358040dbd8b766f43cd92e738))
- **mentor:** adding claw updates better ui ([bf86f0e](https://github.com/iblai/mentorai/commit/bf86f0ed2269dfed01c7dd62a9876d27aeb87b8f))
- **mentor:** fixing for skills and settings tab ([ec85a2d](https://github.com/iblai/mentorai/commit/ec85a2dc8774192fab9759b350bb3c8628e89444))
- **mentor:** skills tab fixes and playwright tests ([223206b](https://github.com/iblai/mentorai/commit/223206b07420ca65961620fe5612d033242ab5b4))

### Tests

- fix hasNonExpiredAuthToken ([d91a6a5](https://github.com/iblai/mentorai/commit/d91a6a510b0ab49baee1766c93bae35b6e8c33d2))

## [0.63.16](https://github.com/iblai/mentorai/compare/v0.63.15...v0.63.16) (2026-05-11)

### Chores

- update iblai-js version ([39bc8da](https://github.com/iblai/mentorai/commit/39bc8dac18a04e7e9a1093c080fa3915e00457f9))

## [0.63.15](https://github.com/iblai/mentorai/compare/v0.63.14...v0.63.15) (2026-05-10)

### Tests

- **e2e:** add real LiveKit voice-call round-trip (vc-07) ([c656273](https://github.com/iblai/mentorai/commit/c656273703267703958596d2d812a92f645f5584))
- **e2e:** add voice-to-text dictation journey with real audio injection ([c3b444c](https://github.com/iblai/mentorai/commit/c3b444ca9a5546cd341bc4c3d05741e78224722e))

## [0.63.14](https://github.com/iblai/mentorai/compare/v0.63.13...v0.63.14) (2026-05-09)

### Chores

- **deps:** bump iblai-js to 1.9.0 ([cee2f56](https://github.com/iblai/mentorai/commit/cee2f56b2fe9e663911e7590ed4bf51ad48beb11))

## [0.63.13](https://github.com/iblai/mentorai/compare/v0.63.12...v0.63.13) (2026-05-08)

### Reverts

- drop out-of-scope reflow + skip-link + voice-call work from [#1596](https://github.com/iblai/mentorai/issues/1596) ([dbce21b](https://github.com/iblai/mentorai/commit/dbce21b519cda83a26b718123111ea9d1a638c8f))

### Chores

- **e2e:** map voice-call-button.tsx to journey 37 sourceFiles ([e1dd9a1](https://github.com/iblai/mentorai/commit/e1dd9a10f2ebf428e744b2a01fc9c7eedb22b4e0))

## [0.63.12](https://github.com/iblai/mentorai/compare/v0.63.11...v0.63.12) (2026-05-08)

### Bug Fixes

- navbar header overflowing when llm name very long ([24f3e7e](https://github.com/iblai/mentorai/commit/24f3e7ee4be941ba0d115f05d0dee0ffbb446161))
- navbar header overflowing when llm name very long > playwright test coverage ([daa3909](https://github.com/iblai/mentorai/commit/daa3909bd832c03c087c6cc3e2a10ee082b49850))
- navbar header overflowing when llm name very long > test coverage ([cc11102](https://github.com/iblai/mentorai/commit/cc111026645b96677aaa39507bb8904e1e732fda))

### Chores

- bump iblai-js version to 1.7.0 ([c85204b](https://github.com/iblai/mentorai/commit/c85204ba9fdcc96bf43be9fbd7c51f7fc3186f86))

## [0.63.11](https://github.com/iblai/mentorai/compare/v0.63.10...v0.63.11) (2026-05-08)

### CI

- updates pr-e2e-tests ([f02f1ba](https://github.com/iblai/mentorai/commit/f02f1ba580774de2ea7094b8b4466aa833bdb279))

## [0.63.10](https://github.com/iblai/mentorai/compare/v0.63.9...v0.63.10) (2026-05-08)

### CI

- **pr-e2e:** add runs-on to reusable workflow calls ([52490ef](https://github.com/iblai/mentorai/commit/52490ef98a41cc04d9e2b86e626fe61068c6130d))

## [0.63.9](https://github.com/iblai/mentorai/compare/v0.63.8...v0.63.9) (2026-05-08)

### Bug Fixes

- **ci:** use generic sed pattern to match any image URI in docker-compose ([33d89c6](https://github.com/iblai/mentorai/commit/33d89c60d7cef4d807bf7541505cf9b1a60e5d79))

## [0.63.8](https://github.com/iblai/mentorai/compare/v0.63.7...v0.63.8) (2026-05-08)

### Tests

- add unit tests for Version and FileUpload components ([a291ad0](https://github.com/iblai/mentorai/commit/a291ad0a9f5e7d0356018b1f0302e6a29df52961))

## [0.63.7](https://github.com/iblai/mentorai/compare/v0.63.6...v0.63.7) (2026-05-08)

### Bug Fixes

- unit test failures from tenant switching cookie and missing mock ([5429638](https://github.com/iblai/mentorai/commit/54296385f1ee3d0252601e135ad3d2cfbaa3f855))

## [0.63.6](https://github.com/iblai/mentorai/compare/v0.63.5...v0.63.6) (2026-05-07)

### CI

- remove aws ecr docker login from pr-e2e-tests.yml ([e56a40e](https://github.com/iblai/mentorai/commit/e56a40e215a0ebfea630ab9e56d915177628787b))

## [0.63.5](https://github.com/iblai/mentorai/compare/v0.63.4...v0.63.5) (2026-05-07)

### CI

- remove aws ecr docker login from pr-e2e-tests.yml ([b06d956](https://github.com/iblai/mentorai/commit/b06d956d5cf7b0032532439f88b8be9ac3fd07d5))

## [0.63.4](https://github.com/iblai/mentorai/compare/v0.63.3...v0.63.4) (2026-05-07)

### CI

- remove aws ecr docker login from pr-e2e-tests.yml ([7e9eb0d](https://github.com/iblai/mentorai/commit/7e9eb0d014cbad1b2e381a884c0f89629c97401d))

## [0.63.3](https://github.com/iblai/mentorai/compare/v0.63.2...v0.63.3) (2026-05-07)

### CI

- use only chrome browser for tests ([4a350a9](https://github.com/iblai/mentorai/commit/4a350a9741de9d61a75bae578953e32bf2a24b7e))

## [0.63.2](https://github.com/iblai/mentorai/compare/v0.63.1...v0.63.2) (2026-05-07)

### CI

- **pr-e2e:** update sed replacement to use OCIR registry for PR image ([14f2b70](https://github.com/iblai/mentorai/commit/14f2b701e7378f4751dde3770582e61c1ae7f70c))

## [0.63.1](https://github.com/iblai/mentorai/compare/v0.63.0...v0.63.1) (2026-05-07)

### CI

- **pr-e2e:** rename runner to iblai-stg-runner ([bda9d2f](https://github.com/iblai/mentorai/commit/bda9d2f58f9167bff3c72620b67a39541e66217e))

## [0.63.0](https://github.com/iblai/mentorai/compare/v0.62.1...v0.63.0) (2026-05-07)

### Features

- add BroadcastChannel for cross-tab tenant switch sync & update CI runner ([1471104](https://github.com/iblai/mentorai/commit/1471104ed78e71476ede15593c610b3241c78f3f))
- set ibl_tenant_switching cookie during tenant switch ([0bc909e](https://github.com/iblai/mentorai/commit/0bc909ec9be65f9a3f4635dbefa0c35c125345b8))

## [0.62.1](https://github.com/iblai/mentorai/compare/v0.62.0...v0.62.1) (2026-05-06)

### Bug Fixes

- ecommerce main tenant update ([87c6ff0](https://github.com/iblai/mentorai/commit/87c6ff012a5631133155c476732848332ea98f9c))
- ecommerce main tenant update ([f401333](https://github.com/iblai/mentorai/commit/f401333e48c31ff5f5c197e5c5d6ca1785f02c36))
- ecommerce main tenant update > test coverage ([a36869c](https://github.com/iblai/mentorai/commit/a36869c8590d9b5ea6c33e48f039328cdd8e7b4a))
- ecommerce main tenant update > test coverage ([7bf86bf](https://github.com/iblai/mentorai/commit/7bf86bf3f10165f882017be3c7294e73dbe6dda3))
- ecommerce main tenant update > test coverage ([df6fcaa](https://github.com/iblai/mentorai/commit/df6fcaa8291ca9c82571e879e1a2c1e7231a9553))

## [0.62.0](https://github.com/iblai/mentorai/compare/v0.61.2...v0.62.0) (2026-05-05)

### Features

- **settings:** add Enhance Document Retrieval toggle ([#1411](https://github.com/iblai/mentorai/issues/1411)) ([0f22af5](https://github.com/iblai/mentorai/commit/0f22af58d18ffea15d1713f9a69b3a9d27225890))

### Tests

- **e2e:** cover Enhance Document Retrieval toggle in Journey 7 ([#1411](https://github.com/iblai/mentorai/issues/1411)) ([2d629d9](https://github.com/iblai/mentorai/commit/2d629d9300591b5cd440ea9c4890af89b9a7159c))

## [0.61.2](https://github.com/iblai/mentorai/compare/v0.61.1...v0.61.2) (2026-05-05)

### Bug Fixes

- render suggested prompts as Markdown in welcome and advanced chat ([e2393d5](https://github.com/iblai/mentorai/commit/e2393d53bf152e916533f8fc056c87fadeb0d06f))

### Tests

- **mentor:** cover Markdown rendering in suggested prompts ([#1179](https://github.com/iblai/mentorai/issues/1179)) ([a3acfbf](https://github.com/iblai/mentorai/commit/a3acfbf717a2253f5ab1e8e5f6d4fb3c05b69aec))

## [0.61.1](https://github.com/iblai/mentorai/compare/v0.61.0...v0.61.1) (2026-05-05)

### Bug Fixes

- **a11y:** add aria-labels to icon-only composer buttons ([93d0f90](https://github.com/iblai/mentorai/commit/93d0f90a5c14ef5b02c375f2090385e2f3abbabe)), closes [#778](https://github.com/iblai/mentorai/issues/778)
- **a11y:** reflow chat composer at narrow viewport and add skip link ([df46180](https://github.com/iblai/mentorai/commit/df46180dc493d9351e0ac0d7c704f75dd51a13c6))

### Chores

- apply prettier formatting drift in unrelated files ([d273263](https://github.com/iblai/mentorai/commit/d27326369dab2221a134b47ef60a6a396a36c57c))

### Tests

- **e2e:** cover composer a11y, reflow, and skip-link journey ([15fe71a](https://github.com/iblai/mentorai/commit/15fe71a6cb251d029cbc8d7bb84d8f58f7bfa3b5)), closes [#chat-input-textarea](https://github.com/iblai/mentorai/issues/chat-input-textarea)

## [0.61.0](https://github.com/iblai/mentorai/compare/v0.60.0...v0.61.0) (2026-05-05)

### Features

- add label to chat input textarea ([b9ac136](https://github.com/iblai/mentorai/commit/b9ac136be241d81cd924547fd38e7abc6c47ca35))

### Bug Fixes

- mark test for flag OFF as FIXME in persistent chat input label journey ([0eeb1dd](https://github.com/iblai/mentorai/commit/0eeb1dd602e1062c945f21e5348427f1d8357ec5))

### Chores

- add playwright tests for chat input label ([ff189d7](https://github.com/iblai/mentorai/commit/ff189d7fbc4e02090ee63deabbe8d7f6615d768a))
- update iblai-js to 1.6.2 ([e59739c](https://github.com/iblai/mentorai/commit/e59739c1d2415f0ecc50a0c4cc47a626b16609c5))
- update unit tests ([6cf1190](https://github.com/iblai/mentorai/commit/6cf11909434705e43ea4db1efcba639f8dc82782))

## [0.60.0](https://github.com/iblai/mentorai/compare/v0.59.6...v0.60.0) (2026-05-04)

### Features

- new chat post message event added to iframe handlers ([761db2a](https://github.com/iblai/mentorai/commit/761db2ad13ac9f1ae9774d0193cb264018f04d2c))

### Bug Fixes

- setting tab playwright test updated and memory tab fixme added for later ([c52f709](https://github.com/iblai/mentorai/commit/c52f70938d4561cdf4622579ed4d69a9f2fab674))

### Chores

- bump iblai-js version to 1.6.1 & pnpm lock updated ([6893d6a](https://github.com/iblai/mentorai/commit/6893d6a441eb5358a4ef00a7dbfed7e04d25bb46))

## [0.59.6](https://github.com/iblai/mentorai/compare/v0.59.5...v0.59.6) (2026-05-04)

### CI

- **pr-e2e:** add unlabeled trigger to allow re-running via label toggle ([3e2ac89](https://github.com/iblai/mentorai/commit/3e2ac8980a3c0eb0b1c24a990a064fb807b4ebcb))

## [0.59.5](https://github.com/iblai/mentorai/compare/v0.59.4...v0.59.5) (2026-05-03)

### CI

- **pr-e2e:** rename ec2-command to ec2-commands to match reusable workflow ([7a9ceb7](https://github.com/iblai/mentorai/commit/7a9ceb7f544da405b90de453086874157d235ccb))

## [0.59.4](https://github.com/iblai/mentorai/compare/v0.59.3...v0.59.4) (2026-05-03)

### CI

- fix pr-e2e-tests ([7365aae](https://github.com/iblai/mentorai/commit/7365aae1ee38c8ee8f94d5065b00b6269d986ae4))
- **pr-e2e:** fix secrets handling and add EC2 deploy step ([e4c85f2](https://github.com/iblai/mentorai/commit/e4c85f24d3ab4a516e4e1ff098625a03515f2036))

## [0.59.3](https://github.com/iblai/mentorai/compare/v0.59.2...v0.59.3) (2026-05-03)

### CI

- **pr-e2e:** add app image build job and EC2 deploy step ([8ad671c](https://github.com/iblai/mentorai/commit/8ad671c7571d9ca22a8d690cb9af6f24b5b08527))

## [0.59.2](https://github.com/iblai/mentorai/compare/v0.59.1...v0.59.2) (2026-05-01)

### Bug Fixes

- **public:** add Amazon provider logo asset ([5066a84](https://github.com/iblai/mentorai/commit/5066a84086a5e913e76c1e09b9d5634c6afa658f))

### Chores

- update iblai-js to 1.5.1 ([160095c](https://github.com/iblai/mentorai/commit/160095c77b1f25457850ac0a3985023aeef558c2))
- update pnpm-lock.yaml file ([978f3e9](https://github.com/iblai/mentorai/commit/978f3e919a600a6bc948b00260b7ca53e026f21e))
- updated pnpm-lock file ([276cf2d](https://github.com/iblai/mentorai/commit/276cf2d05fcd7f5c30995483d834617c436c8e41))

### Tests

- **utils:** cover isLoggedIn missing-localStorage and KaTeX annotation paths ([e5a6bba](https://github.com/iblai/mentorai/commit/e5a6bbacf5ffb8e1b5aaa2fb5e9cde53eae3b285))

## [0.59.1](https://github.com/iblai/mentorai/compare/v0.59.0...v0.59.1) (2026-05-01)

### Chores

- **security:** add pnpm supply chain protections ([055e263](https://github.com/iblai/mentorai/commit/055e263bda4d371b8a547ed51871a58d753f1b0e))

## [0.59.0](https://github.com/iblai/mentorai/compare/v0.58.1...v0.59.0) (2026-05-01)

### Features

- credit coin component integration on header navbar on progress ([585a3f9](https://github.com/iblai/mentorai/commit/585a3f9c836c5e5e8e331fd3e360eaedf39390d4))
- integrating credit balance component + ecommerce update ([ec350f6](https://github.com/iblai/mentorai/commit/ec350f6e4914543fc3eddc85abe2d818d5d70ca3))
- integrating credit balance component + ecommerce update > lint & typechecks issue fixed ([4a447cd](https://github.com/iblai/mentorai/commit/4a447cdc6d5e4666c33e1963f341063b6a3c5725))
- integrating credit balance component + ecommerce update > test issues fixed ([bc065a5](https://github.com/iblai/mentorai/commit/bc065a5ae1565f9f1642532d511f375caa76c428))
- integrating credit balance component + ecommerce update > test issues fixed ([c7a7c28](https://github.com/iblai/mentorai/commit/c7a7c28333d3e4e4ad067931ead172fffbffb1dd))
- integrating credit balance component + ecommerce update > test issues fixed ([fbf6da2](https://github.com/iblai/mentorai/commit/fbf6da2c66dedd09281f4ebf38e3f1401eb30c57))
- integrating credit balance component + ecommerce update > test issues fixed ([958ff1c](https://github.com/iblai/mentorai/commit/958ff1c69203a0eee30558a0556e4efdb544475c))
- integrating credit balance component + ecommerce update > tests coverage included ([545402d](https://github.com/iblai/mentorai/commit/545402d0b2cba3029c3e1558e38ffef67f861254))

### Bug Fixes

- is_enterprise flag replaced to show_paywall ([7e56cd2](https://github.com/iblai/mentorai/commit/7e56cd2ef9413dd9f45ea5c03ea1f38159415c05))
- replace yalc @iblai/iblai-js with registry version 1.1.9 ([d9329eb](https://github.com/iblai/mentorai/commit/d9329ebb87f15f272426ca2594c242d99fde2878))

### Chores

- iblai-js package version bump ([e7ba803](https://github.com/iblai/mentorai/commit/e7ba80395ec896a01831dcda471171a4cc9d9be6))
- pnpm lock update ([eb14c33](https://github.com/iblai/mentorai/commit/eb14c33bf0c0da475a3aaf80272fe2003126e18b))
- pnpm lock updated ([5e0048b](https://github.com/iblai/mentorai/commit/5e0048b922d0d2eddc5682cffb5d942a7204640d))

## [0.58.1](https://github.com/iblai/mentorai/compare/v0.58.0...v0.58.1) (2026-05-01)

### Bug Fixes

- **mentor:** adding fixed for the memory tab ([1930322](https://github.com/iblai/mentorai/commit/1930322c8e0dc75afc8f02991b2a790b6ac5fa1f))

## [0.58.0](https://github.com/iblai/mentorai/compare/v0.57.2...v0.58.0) (2026-04-30)

### Features

- polish "mentorAI" brand mentions in user-visible copy ([ab8ea4e](https://github.com/iblai/mentorai/commit/ab8ea4e5a1781078d2e5f1dae79f1fb80d617652))
- replace "Mentor" with "Agent" across the SPA UI ([f26db9b](https://github.com/iblai/mentorai/commit/f26db9b8f74d8442c079a8b6070e2c01bc051aed))

### Tests

- **e2e:** align Playwright assertions with the Mentor → Agent rename ([ca99a93](https://github.com/iblai/mentorai/commit/ca99a93e1f86cba48bdc263514eea351d7a06570))
- **e2e:** extend explore-page wait timeouts to 2 min for cold-load race ([4fd87c8](https://github.com/iblai/mentorai/commit/4fd87c8dca4bf6bdcdf9706ace5f162db22e31e4))
- **e2e:** mark non-admin "no Audit tab" test as fixme ([55889a0](https://github.com/iblai/mentorai/commit/55889a0aaefe3449612221d2b6657548b35b7c13))
- **e2e:** restructure memory-tab tests to isolate per-test setup ([9931bb0](https://github.com/iblai/mentorai/commit/9931bb06dbcecb88bf5336ba4da0c19a996e939e))

## [0.57.2](https://github.com/iblai/mentorai/compare/v0.57.1...v0.57.2) (2026-04-30)

### CI

- add PR E2E pipeline and make legacy SPA validations dispatch-only ([99d3454](https://github.com/iblai/mentorai/commit/99d3454cc80a60400769d7e52dcb29569c50837d))

## [0.57.1](https://github.com/iblai/mentorai/compare/v0.57.0...v0.57.1) (2026-04-29)

### Bug Fixes

- replace non-existent chatActions.setMetadata with setIframeContext and add react-paginate dep ([349387e](https://github.com/iblai/mentorai/commit/349387ec4945094f56cb2e018e93e2ccb0c9d053))

## [0.57.0](https://github.com/iblai/mentorai/compare/v0.56.6...v0.57.0) (2026-04-29)

### Features

- **header:** remove "My Mentors" trigger from header ([15b9e4b](https://github.com/iblai/mentorai/commit/15b9e4b6dca2f08af356944a21f928cec5820735))
- **nav-bar:** remove "My Mentors" button from platform navbar ([4e66c75](https://github.com/iblai/mentorai/commit/4e66c75fec4894cabab6231f54c076be963ea1b6))

### Refactors

- **constants:** drop MODALS.MY_MENTORS ([cb33817](https://github.com/iblai/mentorai/commit/cb3381799e813f493c210a5864b5b59ed3b5a53a))
- **hooks:** drop My Mentors navigation helpers and meta+shift+e shortcut ([6938e17](https://github.com/iblai/mentorai/commit/6938e17cd63d1d87bd7c42185cfcda31cb3db5cb))
- **modals:** delete MyMentorsModal and unwire from container ([b1035f8](https://github.com/iblai/mentorai/commit/b1035f8fb4fa71d7b76456d06defbd7f218808c2))

### Chores

- **projects:** remove dead MyMentorsModal mount in project landing page ([1f20892](https://github.com/iblai/mentorai/commit/1f2089237b9a0bd9d3a8fe8b8b537cd42ac36b51))

### Documentation

- **e2e:** drop coverage entries for My Mentors removal ([b04b189](https://github.com/iblai/mentorai/commit/b04b1890318ea9226523242717ab586c4baf6aab))
- **e2e:** mark My Mentors entries deprecated instead of deleting ([e210cbf](https://github.com/iblai/mentorai/commit/e210cbf08953cb2f1d8df24c718934641ff1f8b0))

### Tests

- **e2e:** remove My Mentors specs and page-object helpers ([fa107c5](https://github.com/iblai/mentorai/commit/fa107c54262b6d647d5cff1b6883c60ec7fbb43c))
- **hot-keys-wrapper:** cover useShortcuts wiring and null render ([3dd6a93](https://github.com/iblai/mentorai/commit/3dd6a93052f296a9e6895b0a8c2ef02bdb1154e0))
- **user-navigate:** cover sidebar rbacResource branches and Workflows no-mentor early return ([43d9953](https://github.com/iblai/mentorai/commit/43d99535f3009bcbfb06f97b5da047a89dc000b5))

## [0.56.6](https://github.com/iblai/mentorai/compare/v0.56.5...v0.56.6) (2026-04-29)

### Bug Fixes

- **e2e:** fixes for memory tests ([a90f749](https://github.com/iblai/mentorai/commit/a90f7490ec5192c7fbd8f3186ba33f881a87a65c))
- **mentor:** adding fix for the audit log RBAC ([c6d2389](https://github.com/iblai/mentorai/commit/c6d23896dcd1d6c6a81648518c8a7f3d423fad77))
- **mentor:** adding memory fixes for the playwright and memory categories ([b7d1759](https://github.com/iblai/mentorai/commit/b7d1759f3ec7c8ee64461fc8d39514a7d58f9f5b))
- **mentor:** analytics to use real username and memory validations in forms ([80b4ddd](https://github.com/iblai/mentorai/commit/80b4ddda94d64a9c57d0661105665b58ae2fa92a))

## [0.56.5](https://github.com/iblai/mentorai/compare/v0.56.4...v0.56.5) (2026-04-28)

### Bug Fixes

- **e2e:** correct spec file names in coverage files [skip ci] ([3d10224](https://github.com/iblai/mentorai/commit/3d10224cbfaa09527b6d3848e91a7e74caddfa91))
- **e2e:** increase timeout for anonymous chat response assertion ([8c32aaa](https://github.com/iblai/mentorai/commit/8c32aaaab8b4855a040d2217082310df31c70ca3))
- **e2e:** update audit log URL and replace fixed timeouts in suggested prompts spec ([8494641](https://github.com/iblai/mentorai/commit/84946418a38be1f0112598119df992de732c9e03))
- **prompts:** add delete, run and pagination for suggested prompts ([c0d7959](https://github.com/iblai/mentorai/commit/c0d7959ad572635a868e5d875d17a3f2706481b5)), closes [#1176](https://github.com/iblai/mentorai/issues/1176)
- **providers:** preserve Error object in getMentorPublicSettings catch ([#343](https://github.com/iblai/mentorai/issues/343)) ([096ff67](https://github.com/iblai/mentorai/commit/096ff67591ab2a1ac276adfa0f50400e116a825c))

### Chores

- **e2e:** update coverage for suggested prompts feature [skip ci] ([afb262b](https://github.com/iblai/mentorai/commit/afb262bafa9b95d3943609e078abb606900cadca))
- **prompts:** remove unused cn import ([94060a5](https://github.com/iblai/mentorai/commit/94060a51f7566c2cc0f4a9f323a5d9e3f18ae965))

### Tests

- **prompts-tab:** add unit tests for CopyButton ([aa8bf9b](https://github.com/iblai/mentorai/commit/aa8bf9b6b3b5f4cffdc856d87b22b0de120cb3c6))
- **prompts:** add non-admin RBAC test for suggested prompts ([203f593](https://github.com/iblai/mentorai/commit/203f5934c955f1e32985e98ae5c95628b9eb993f))

## [0.56.4](https://github.com/iblai/mentorai/compare/v0.56.3...v0.56.4) (2026-04-27)

### Chores

- **deps:** bump @iblai/iblai-js to 1.4.17 ([20bd931](https://github.com/iblai/mentorai/commit/20bd9318c2ad972165ff0ba3bf3c9940854b73d0))

## [0.56.3](https://github.com/iblai/mentorai/compare/v0.56.2...v0.56.3) (2026-04-27)

### Chores

- **deps:** bump @iblai/iblai-js to 1.4.13 ([74a1eff](https://github.com/iblai/mentorai/commit/74a1efffe2f70ed48fd1a367e70bfcca4d513533))

## [0.56.2](https://github.com/iblai/mentorai/compare/v0.56.1...v0.56.2) (2026-04-27)

### Bug Fixes

- **e2e:** correct audit log URL pattern to match /analytics/audit ([6db3bfd](https://github.com/iblai/mentorai/commit/6db3bfd595758b0a2d57e7f2b39d5dcbe21fbc5c))

## [0.56.1](https://github.com/iblai/mentorai/compare/v0.56.0...v0.56.1) (2026-04-24)

### Bug Fixes

- **mentor:** adding fix for the playwright test for workflows preview new chat ([8c4ccc2](https://github.com/iblai/mentorai/commit/8c4ccc2f067bad622ee5a7033447681125c783c4))

## [0.56.0](https://github.com/iblai/mentorai/compare/v0.55.0...v0.56.0) (2026-04-24)

### Features

- proactive message via postmessage API on progress ([a688217](https://github.com/iblai/mentorai/commit/a688217811d431f015f647171fdb1fd05a3f35c2))
- proactive messaging via post message API ([804d274](https://github.com/iblai/mentorai/commit/804d274dd3954f0ed14695af18ace6a55a2c7b60))
- proactive messaging via postmessage API functionality added ([cee2662](https://github.com/iblai/mentorai/commit/cee266275ecb00287369aeda753457c69c7e852d))
- proactive messaging via postmessage API functionality added > test coverage added ([bdd86d8](https://github.com/iblai/mentorai/commit/bdd86d88cd1cae95a8c7e614ca4b1f588707dc4c))
- proactive messaging via postmessage API functionality added > test coverage added ([2625768](https://github.com/iblai/mentorai/commit/2625768d0b87f0a5ca3b1da573acb56478f304af))
- proactive messaging via postmessage API functionality added > test coverage added ([78e0574](https://github.com/iblai/mentorai/commit/78e05748e8b0c45eea4145bde9a8c33bd248f4fc))

### Bug Fixes

- typing sendChatMessageHandler props ([47b7f2c](https://github.com/iblai/mentorai/commit/47b7f2c6aa2a37ab7bf7d2326b07470692d9c069))

## [0.55.0](https://github.com/iblai/mentorai/compare/v0.54.1...v0.55.0) (2026-04-23)

### Features

- **mentor:** Adding playwright test memory hide for non authenticates user ([3da9390](https://github.com/iblai/mentorai/commit/3da9390385e4524623cc744f9119248044d1fd11))

### Bug Fixes

- **mentor:** fixing user data schema for full name as optional ([0dfdb35](https://github.com/iblai/mentorai/commit/0dfdb359a41c9ec9a7b286213bde833700a37e6f))
- **mentor:** full name as nullable and anonymous mentor to have memory ([404e750](https://github.com/iblai/mentorai/commit/404e7504edcc30ad1f9bd94dc7d3217ce6fabc22))

## [0.54.1](https://github.com/iblai/mentorai/compare/v0.54.0...v0.54.1) (2026-04-23)

### Bug Fixes

- **a11y:** harden ESC handler and add tests for embed close ([#772](https://github.com/iblai/mentorai/issues/772)) ([5c82442](https://github.com/iblai/mentorai/commit/5c82442d62d98ba83a9b81ce15cc7d157d6cf243))

## [0.54.0](https://github.com/iblai/mentorai/compare/v0.53.1...v0.54.0) (2026-04-23)

### Features

- **mentor:** add Markdown file support to dataset ingestion ([e83fb7d](https://github.com/iblai/mentorai/commit/e83fb7d41bf1ae927eb9fefd854dd64d9a35ec01))

## [0.53.1](https://github.com/iblai/mentorai/compare/v0.53.0...v0.53.1) (2026-04-23)

### Bug Fixes

- **e2e:** fall back to Cancel button when Escape fails on Copy Mentor dialog ([ed22103](https://github.com/iblai/mentorai/commit/ed22103404d709091243db4f1739054f89eb10ce))

## [0.53.0](https://github.com/iblai/mentorai/compare/v0.52.1...v0.53.0) (2026-04-23)

### Features

- data reports mentor id query param added > test coverage added ([6082569](https://github.com/iblai/mentorai/commit/6082569a1e509bec5b2111d5aad85debfc6fed09))

## [0.51.2-patch-1](https://github.com/iblai/mentorai/compare/v0.52.1...v0.53.0) (2026-04-22)

### Features

- bump version to 0.51.2-patch-1 ([6e9ab07](https://github.com/iblai/mentorai/commit/6e9ab07341a123cec6161dc2fb48166947051a5d))
- data reports mentor id query param added ([2ad1b35](https://github.com/iblai/mentorai/commit/2ad1b354af4ad7462d20960083a75da9b797bee3))

## [0.52.1](https://github.com/iblai/mentorai/compare/v0.52.0...v0.52.1) (2026-04-23)

### Bug Fixes

- **mentor:** suppress chat tooltip flash on non-keyboard focus ([98fd45c](https://github.com/iblai/mentorai/commit/98fd45cf592c4222bae69eedad64a5379d1d1000))
- **tests:** update unit tests to 100% coverage ([35b99c2](https://github.com/iblai/mentorai/commit/35b99c2a927c13991050f8bef995d068b26b9d0f))

### Chores

- **e2e:** reconcile COVERAGE.md and coverage.json to 323/41 ([aad0476](https://github.com/iblai/mentorai/commit/aad04765ccc659c7564af722a8e64cd2c2cf09f5))

### Tests

- **mentor:** add fixme e2e coverage for [#576](https://github.com/iblai/mentorai/issues/576) tooltip focus fix ([aed2562](https://github.com/iblai/mentorai/commit/aed25629b8a85abd397de8769014e394cd73d23f))

## [0.52.0](https://github.com/iblai/mentorai/compare/v0.51.5...v0.52.0) (2026-04-23)

### Features

- **chat:** add loading spinner for cached session message retrieval ([3b70a63](https://github.com/iblai/mentorai/commit/3b70a6347db2782559bc5e130352795d47495026))

### Bug Fixes

- **e2e:** update heading role queries for workflows to include level and exact match ([4a9c025](https://github.com/iblai/mentorai/commit/4a9c0256a96520e037b375158a79cc7210b7fc0f))

### Tests

- **chat:** add tests for loading spinner behavior during cached session retrieval ([e8c1f3b](https://github.com/iblai/mentorai/commit/e8c1f3b15044a9663782e2fc8f79a7224488a95b))

## [0.51.5](https://github.com/iblai/mentorai/compare/v0.51.4...v0.51.5) (2026-04-23)

### Bug Fixes

- **e2e:** rewrite journey 14 to properly test anonymous public access ([fa99431](https://github.com/iblai/mentorai/commit/fa9943173df8529398d3b7eadfcc253520391050))

## [0.51.4](https://github.com/iblai/mentorai/compare/v0.51.3...v0.51.4) (2026-04-22)

### Bug Fixes

- bump iblai-js to 1.4.9, increase auth setup timeouts, fix entity decode order ([31d9f12](https://github.com/iblai/mentorai/commit/31d9f12309c622df5a8c4cb983da978024231678))

### Chores

- updates pnpm lock file ([94f6f44](https://github.com/iblai/mentorai/commit/94f6f443e9e3e3b341901c87e05fd916918dc62d))

## [0.51.3](https://github.com/iblai/mentorai/compare/v0.51.2...v0.51.3) (2026-04-22)

### Bug Fixes

- **e2e:** deduplicate 401-triggered auth redirects in setup ([2991709](https://github.com/iblai/mentorai/commit/299170980f83aad70728058e074fe5abf86c3fbb))

## [0.51.2](https://github.com/iblai/mentorai/compare/v0.51.1...v0.51.2) (2026-04-22)

### Bug Fixes

- **e2e:** handle Chromium net::ERR_ABORTED in navigation retry logic ([a6a534a](https://github.com/iblai/mentorai/commit/a6a534a06ecb79f19e5619eecf1460d1db2fdf01))

## [0.51.1](https://github.com/iblai/mentorai/compare/v0.51.0...v0.51.1) (2026-04-22)

### Bug Fixes

- **test-full-pipeline:** wrap run-tests `if:` with always() to bypass GHA transitive-skip ([168911e](https://github.com/iblai/mentorai/commit/168911ed7b300197254eaa911dd16b4c92734b47)), closes [#24792062653](https://github.com/iblai/mentorai/issues/24792062653)

## [0.51.0](https://github.com/iblai/mentorai/compare/v0.50.3...v0.51.0) (2026-04-22)

### Features

- **test-full-pipeline:** add skip-infra-launch input (default true) ([073afdb](https://github.com/iblai/mentorai/commit/073afdb4820bd0d32ca93e58148040bf52106c13))

## [0.50.3](https://github.com/iblai/mentorai/compare/v0.50.2...v0.50.3) (2026-04-22)

### Bug Fixes

- **mentor:** adding fix for the audit and memory for email ([28b08a6](https://github.com/iblai/mentorai/commit/28b08a6fb4811bc0d83f8144670ecc670fe422f6))

### Chores

- **mentor:** version bump for iblai-js ([3c64534](https://github.com/iblai/mentorai/commit/3c6453431d0fd1c81bab6f58868a822489b4c45e))

## [0.50.2](https://github.com/iblai/mentorai/compare/v0.50.1...v0.50.2) (2026-04-21)

### CI

- grant contents:read to GITHUB_TOKEN so checkout can fetch the repo ([43f84e9](https://github.com/iblai/mentorai/commit/43f84e9775afce21b22f142df9826ea7ce33f406))

## [0.50.1](https://github.com/iblai/mentorai/compare/v0.50.0...v0.50.1) (2026-04-21)

### CI

- grant contents:read to GITHUB_TOKEN so checkout can fetch the repo ([483b2ca](https://github.com/iblai/mentorai/commit/483b2caa062121cf0b3c3997b2db8b0e8a5f496e))

## [0.50.0](https://github.com/iblai/mentorai/compare/v0.49.1...v0.50.0) (2026-04-21)

### Features

- access tab > analytics viewer role added ([30e0e7a](https://github.com/iblai/mentorai/commit/30e0e7a9947d9c1c4848ca6eb500aff99fa680ce))
- access tab > analytics viewer role added > playwright test coverage ([90a9ba5](https://github.com/iblai/mentorai/commit/90a9ba551f5e0148818d528aca489941fad9073d))
- access tab > analytics viewer role added > unit test coverage ([e2a2178](https://github.com/iblai/mentorai/commit/e2a217811ce2900cf06f5cf1f3022ebd3e2c0b1e))

## [0.49.1](https://github.com/iblai/mentorai/compare/v0.49.0...v0.49.1) (2026-04-21)

### Bug Fixes

- **mentor:** close welcome WebSocket with explicit status code 1000 ([3bd0a9f](https://github.com/iblai/mentorai/commit/3bd0a9f13da7386544f709bd182c531c6ca28088))

## [0.49.0](https://github.com/iblai/mentorai/compare/v0.48.0...v0.49.0) (2026-04-21)

### Features

- **chat:** add speaker button to read AI messages aloud ([ba31e0f](https://github.com/iblai/mentorai/commit/ba31e0f48f1d92e83cd0ae4fa44bd146b246fe23))
- **chat:** use stop icon while speaking aloud ([00c7193](https://github.com/iblai/mentorai/commit/00c71933d15296d168c8e19a64b824226a957d9e))

### Bug Fixes

- **chat:** update button label for speech control to improve readability ([b1ae4b0](https://github.com/iblai/mentorai/commit/b1ae4b01cf740dafe1c8e58c1caa1523717bf3cb))

### Tests

- **e2e:** add journey 40 for AI message read aloud button ([112f318](https://github.com/iblai/mentorai/commit/112f31885d0f72e281cc044019b0a51931c952e5))

## [0.48.0](https://github.com/iblai/mentorai/compare/v0.47.13...v0.48.0) (2026-04-21)

### Features

- add prod-images-tag input to test-full-pipeline workflow ([bb8b6c8](https://github.com/iblai/mentorai/commit/bb8b6c8bd4f6400b925ef6d74bd35314ba51e459))

## [0.47.13](https://github.com/iblai/mentorai/compare/v0.47.12...v0.47.13) (2026-04-20)

### CI

- **test-full-pipeline:** grant contents:read so reusable checkout works ([6cc9660](https://github.com/iblai/mentorai/commit/6cc966087a3b28da983ca72bccffa365ef9a7de8))

## [0.47.12](https://github.com/iblai/mentorai/compare/v0.47.11...v0.47.12) (2026-04-20)

### CI

- **test-full-pipeline:** make EC2 termination optional ([53709e5](https://github.com/iblai/mentorai/commit/53709e55121791acc42010f2d6fe2ba6d5bf9922))

## [0.47.11](https://github.com/iblai/mentorai/compare/v0.47.10...v0.47.11) (2026-04-20)

### Bug Fixes

- update page objects and playwright coverage ([0f04c6e](https://github.com/iblai/mentorai/commit/0f04c6e4c9eff02e31c7d6dcd8760bfc425f51fa))

### Refactors

- **e2e:** remove toast visibility checks for user agreement toggle tests ([451dc72](https://github.com/iblai/mentorai/commit/451dc72639520387b0267e74c1870319730f5e7e))

## [0.47.10](https://github.com/iblai/mentorai/compare/v0.47.9...v0.47.10) (2026-04-20)

### Bug Fixes

- **security:** add permissions: {} to all workflows ([d18796d](https://github.com/iblai/mentorai/commit/d18796d8d90ffab9fc4fce2b8ce90e63491b3392))
- **security:** address CodeQL alerts - SSRF, TLS, redirect, sanitization ([7d8a96e](https://github.com/iblai/mentorai/commit/7d8a96e25edff3e36e9eb890c5f9381a87c59c57))

## [0.47.9](https://github.com/iblai/mentorai/compare/v0.47.8...v0.47.9) (2026-04-20)

### CI

- double max-wait for full pipeline tests to 3 hours ([6c668bb](https://github.com/iblai/mentorai/commit/6c668bb8778e1a58f3d60070422b668fda93d309))

## [0.47.8](https://github.com/iblai/mentorai/compare/v0.47.7...v0.47.8) (2026-04-19)

### Bug Fixes

- **security:** add SSRF protection to WebCache fetch_from_network ([ed5999b](https://github.com/iblai/mentorai/commit/ed5999bb45f7ace1dac1d8054ac0e44c997f333e))

## [0.47.7](https://github.com/iblai/mentorai/compare/v0.47.6...v0.47.7) (2026-04-19)

### Chores

- **deps:** cargo update all Tauri dependencies ([d1b0bbc](https://github.com/iblai/mentorai/commit/d1b0bbcb5a6f9da2b09724caad84090ea529b3da))

## [0.47.6](https://github.com/iblai/mentorai/compare/v0.47.5...v0.47.6) (2026-04-19)

### Bug Fixes

- **deps:** update bytes 1.11.0 -> 1.11.1 in Cargo.lock ([68915ec](https://github.com/iblai/mentorai/commit/68915ecf851a1f12834ba036bf6099a7131ddf92)), closes [#46](https://github.com/iblai/mentorai/issues/46)

## [0.47.5](https://github.com/iblai/mentorai/compare/v0.47.4...v0.47.5) (2026-04-19)

### Bug Fixes

- **deps:** fix misspelled lodash/lodash-es overrides ([bc615f2](https://github.com/iblai/mentorai/commit/bc615f2042e2885be3598b587d9f9c3d36d4af84))
- **deps:** remove bogus npm overrides and update Cargo.lock ([b95371a](https://github.com/iblai/mentorai/commit/b95371ae481015e969768f731ca99f016637537e))

## [0.47.4](https://github.com/iblai/mentorai/compare/v0.47.3...v0.47.4) (2026-04-19)

### Bug Fixes

- **deps:** add more security overrides for transitive vulnerabilities ([a0c6632](https://github.com/iblai/mentorai/commit/a0c663287807762c535b9b7cd11c47a4519299ee))
- **deps:** add security overrides and bump next to 15.5.15 ([ebdf831](https://github.com/iblai/mentorai/commit/ebdf831a546d1cca34654dd4efa25cc3465ee91c))
- **deps:** override basic-ftp and follow-redirects for security patches ([22e5b4d](https://github.com/iblai/mentorai/commit/22e5b4d68244fcb2a41e20322da9aef61957a555)), closes [#143](https://github.com/iblai/mentorai/issues/143)

### Chores

- **release:** v0.47.3 ([438c209](https://github.com/iblai/mentorai/commit/438c2097e154f718ee94c099dfc1d191865243df))

- fix(deps): add security overrides and bump next to 15.5.15 (ebdf831)
- fix(deps): override basic-ftp and follow-redirects for security patches (22e5b4d)

## [0.47.3](https://github.com/iblai/mentorai/compare/v0.47.2...v0.47.3) (2026-04-19)

### Chores

- bump nextjs version ([1a650f0](https://github.com/iblai/mentorai/commit/1a650f01e1eed67700a0d7b08b965b69e3e566c0))

## [0.47.2](https://github.com/iblai/mentorai/compare/v0.47.1...v0.47.2) (2026-04-19)

### Chores

- bump next from 15.3.6 to 15.5.14 ([dfd1435](https://github.com/iblai/mentorai/commit/dfd143506c2beb60c809da3642646346dad358a3))
- update pnpm-lock.yaml ([ec9cf09](https://github.com/iblai/mentorai/commit/ec9cf094cc68fa5ac0ff696c63359cb63397084a))

## [0.47.1](https://github.com/iblai/mentorai/compare/v0.47.0...v0.47.1) (2026-04-19)

### Chores

- remove electron and electron-builder ([517028e](https://github.com/iblai/mentorai/commit/517028efd1ba5f483ad618850c575c2ae99bbe25)), closes [#54](https://github.com/iblai/mentorai/issues/54)

## [0.47.0](https://github.com/iblai/mentorai/compare/v0.46.5...v0.47.0) (2026-04-17)

### Features

- **mentor:** adding audit logs for analytics and edit mentor ([7bf80fa](https://github.com/iblai/mentorai/commit/7bf80fa828b4e7bd655f387211ca27dea986fb26))

### Bug Fixes

- **e2e:** adding coverage json fixes for the test mapping ([9bcc469](https://github.com/iblai/mentorai/commit/9bcc4690e87b4780e205016c2cb3f669f05a64e1))
- **e2e:** adding e2e coverage changelogs ([b202b18](https://github.com/iblai/mentorai/commit/b202b18e3aefb9444e2f0e92a0c1602a0b474216))
- **e2e:** adding fix for workflow tests ([aed038b](https://github.com/iblai/mentorai/commit/aed038bc896ef5419907a6ea9eb867b9b203fcbc))
- **mentor:** pre push hook debug fixes ([260c1f4](https://github.com/iblai/mentorai/commit/260c1f46dbcd15b9188eaeb1d1b7021587acc337))
- **mentor:** pre push hook debug fixes ([93192ad](https://github.com/iblai/mentorai/commit/93192adf2bbcbb568c8941e828ce0e45bda75c16))
- **mentor:** test coverage for header component ([e3a7a84](https://github.com/iblai/mentorai/commit/e3a7a84750949dd4b87bebe1ec0c3841e62e011e))
- replace yalc @iblai/iblai-js with registry version 1.1.9 ([bf26f7a](https://github.com/iblai/mentorai/commit/bf26f7adf69082351cd927e6206900332f4ce67f))

### Chores

- **mentor:** adding playwright tests and hooks changes ([a8f9380](https://github.com/iblai/mentorai/commit/a8f9380dc497895047e2d299a501c858fb9a96bc))
- **mentor:** removing yalc ([c7a29fb](https://github.com/iblai/mentorai/commit/c7a29fb9058857a3e42ee43f6cab17e457744453))

## [0.46.5](https://github.com/iblai/mentorai/compare/v0.46.4...v0.46.5) (2026-04-16)

### Bug Fixes

- expand the chat widgets to 100% ([cc37c1f](https://github.com/iblai/mentorai/commit/cc37c1fcb83f2d7e42a6600d9446d44f7b18b805))
- **tests:** fixed playwright tests ([236460f](https://github.com/iblai/mentorai/commit/236460f102a46b2c2416c7591e0384a6858df25d))

## [0.46.4](https://github.com/iblai/mentorai/compare/v0.46.3...v0.46.4) (2026-04-16)

### Bug Fixes

- **e2e:** re-enable analytics tab tests and fixme financial/CSV editor tests ([e3e3b9f](https://github.com/iblai/mentorai/commit/e3e3b9f3c2a268af1228f91d0c098573266e5f99))

## [0.46.3](https://github.com/iblai/mentorai/compare/v0.46.2...v0.46.3) (2026-04-15)

### Bug Fixes

- **mentor:** adding fixes for unit tests in memory ([7d7f2dd](https://github.com/iblai/mentorai/commit/7d7f2ddb712e3b1f363e10ab7723d8f80084b751))
- **mentor:** lint check fixes ([93c5b77](https://github.com/iblai/mentorai/commit/93c5b7798034d59e95a875e5f18378272b924abc))

### Chores

- **e2e:** update coverage for memory category management and tenant memory toggle [skip ci] ([7852d66](https://github.com/iblai/mentorai/commit/7852d66f110d19a9fad246bb7d0085217a86f8f6))
- **mentor:** adding memory categories and students memory ([48744c4](https://github.com/iblai/mentorai/commit/48744c4ae3f4405b268d5ac0632e3963894e302c))
- **mentor:** fixes for the mem search status ([0cd1578](https://github.com/iblai/mentorai/commit/0cd1578d5c871fc19c31df958a2ce4ffb60dcbb5))
- **mentor:** version bump for iblai-js ([ab7e0af](https://github.com/iblai/mentorai/commit/ab7e0af8ecc6c5c0ca8c194933f90688985f3f85))

### Tests

- **mentor:** 95% coverage for unit tests ([27794f0](https://github.com/iblai/mentorai/commit/27794f0c0fedc663e1f6a34e35e5b6cb86a6d007))

## [0.46.2](https://github.com/iblai/mentorai/compare/v0.46.1...v0.46.2) (2026-04-10)

### Bug Fixes

- **e2e:** use accessible locator for workflow name input ([82fffc4](https://github.com/iblai/mentorai/commit/82fffc4b7d2fab3e714b87cca70b7db40ef11517))

## [0.46.1](https://github.com/iblai/mentorai/compare/v0.46.0...v0.46.1) (2026-04-10)

### Bug Fixes

- **e2e:** replace arbitrary timeout with waitForResponse and fix workflow locators ([23443e3](https://github.com/iblai/mentorai/commit/23443e3f21156257d6fbed3520cb637d39ed1d0f))

## [0.46.0](https://github.com/iblai/mentorai/compare/v0.45.17...v0.46.0) (2026-04-10)

### Features

- pass metadata from CONTEXT_UPDATE iframe message and bump @iblai/iblai-js to 1.3.10 ([abda55a](https://github.com/iblai/mentorai/commit/abda55a1eb9961638144655acdd48d4f101e644e))

## [0.45.17](https://github.com/iblai/mentorai/compare/v0.45.16...v0.45.17) (2026-04-10)

### Bug Fixes

- failing chat history export test fixed ([3acfb44](https://github.com/iblai/mentorai/commit/3acfb44bf152939bc3a9b6b0b1ccaddadedadb1c))
- multi aria-labels in workflow detail ([7abf327](https://github.com/iblai/mentorai/commit/7abf327e8badb08da27f8ed233ad743a13303c57))

## [0.45.16](https://github.com/iblai/mentorai/compare/v0.45.15...v0.45.16) (2026-04-09)

### Bug Fixes

- resolve strict mode violation for "More options" button and allow CI bot tools ([d35161b](https://github.com/iblai/mentorai/commit/d35161b34452dcfe53aa8138fd4296a01228e0e8)), closes [#main-content-container](https://github.com/iblai/mentorai/issues/main-content-container)

## [0.45.15](https://github.com/iblai/mentorai/compare/v0.45.14...v0.45.15) (2026-04-09)

### Bug Fixes

- **ci:** instruct coverage bot to actually execute gh pr review command ([d8df598](https://github.com/iblai/mentorai/commit/d8df598a452c069c78adeb7eaeff3c16978db1eb))

## [0.45.14](https://github.com/iblai/mentorai/compare/v0.45.13...v0.45.14) (2026-04-09)

### Bug Fixes

- **ci:** skip e2e coverage bot for Dependabot PRs ([c4ec729](https://github.com/iblai/mentorai/commit/c4ec72925a35389c267cdbbfd4993f36a2bdcc60))

## [0.45.13](https://github.com/iblai/mentorai/compare/v0.45.12...v0.45.13) (2026-04-09)

### Bug Fixes

- **ci:** remove claude-review-coverage job references from spa-pr-validation ([d3156df](https://github.com/iblai/mentorai/commit/d3156df4b631db7fa266a27f80d2ae3d6280a501))

## [0.45.12](https://github.com/iblai/mentorai/compare/v0.45.11...v0.45.12) (2026-04-09)

### Bug Fixes

- **e2e:** fix workflow bot if condition and improve workflow test utils ([a4b2154](https://github.com/iblai/mentorai/commit/a4b215432b44f5f14042a8aeb316bb3fb97cee5d))

## [0.45.11](https://github.com/iblai/mentorai/compare/v0.45.10...v0.45.11) (2026-04-08)

### Bug Fixes

- register new ALB target before deregistering old ([54bff2f](https://github.com/iblai/mentorai/commit/54bff2f94f93ff2e76a0f19f265c7b5bf6a6fc71))

## [0.45.10](https://github.com/iblai/mentorai/compare/v0.45.9...v0.45.10) (2026-04-08)

### Chores

- add mamigot as code owner for entire repo ([613f0ea](https://github.com/iblai/mentorai/commit/613f0ea8cb476f433fe9343a9aab62d064037bbc))

## [0.45.9](https://github.com/iblai/mentorai/compare/v0.45.8...v0.45.9) (2026-04-08)

## [0.45.8](https://github.com/iblai/mentorai/compare/v0.45.7...v0.45.8) (2026-04-08)

### Tests

- full pipeline — launch → OCI playwright tests → terminate ([5d89faa](https://github.com/iblai/mentorai/commit/5d89faa6fdf48e5279a3c1a5fe2ee10d79d90516))

## [0.45.7](https://github.com/iblai/mentorai/compare/v0.45.6...v0.45.7) (2026-04-08)

### Chores

- remove test workflows ([c382836](https://github.com/iblai/mentorai/commit/c3828360e80cd5f12acb968804815d39cc85ef3d))

## [0.45.6](https://github.com/iblai/mentorai/compare/v0.45.5...v0.45.6) (2026-04-08)

### Bug Fixes

- **e2e:** fix auth setup redirect loop and add e2e coverage bot ([9c278a7](https://github.com/iblai/mentorai/commit/9c278a74dc79711940caca5092c083e59861aa42))

## [0.45.5](https://github.com/iblai/mentorai/compare/v0.45.4...v0.45.5) (2026-04-08)

### Tests

- add focused launch flow test workflow ([4e5b639](https://github.com/iblai/mentorai/commit/4e5b63919d815968a8d38811e302fbd61d98b382))

## [0.45.4](https://github.com/iblai/mentorai/compare/v0.45.3...v0.45.4) (2026-04-08)

### Bug Fixes

- handle workflow_dispatch — skip PR-specific jobs, fallback pr-number ([5559f13](https://github.com/iblai/mentorai/commit/5559f130b0bcd3bd84f61a4644715c9f9c6de7f8))

### Tests

- add minimal workflow to debug startup_failure ([fcabf61](https://github.com/iblai/mentorai/commit/fcabf6144136076e55feec144e07c5301efa326d))

## [0.45.3](https://github.com/iblai/mentorai/compare/v0.45.2...v0.45.3) (2026-04-08)

### Bug Fixes

- address TypeScript ignore comments in prompts and safety tabs for better type handling ([a6d6739](https://github.com/iblai/mentorai/commit/a6d67396469d84b6fbf0abed826162390dcb6fde))
- mark tests in mentor history and memory tabs as FIXME due to flow changes ([d5deb78](https://github.com/iblai/mentorai/commit/d5deb78bf63de35b97761899681d6be78af1ec05))
- **tests:** update button mock implementation and enhance accessibility in command items ([9bfae2c](https://github.com/iblai/mentorai/commit/9bfae2c0eec45565c8f5d7fb0631e048d75e1e4b))
- update unit tests ([187d35c](https://github.com/iblai/mentorai/commit/187d35cd24162833f31419748e39a599fa32ea37))

### Chores

- fixed typecheck issues ([e352b3e](https://github.com/iblai/mentorai/commit/e352b3ea048b9e0e473010c1da9aa1baeabb4c19))
- **tests:** update unit tests coverage for use screen sharing hook ([727a883](https://github.com/iblai/mentorai/commit/727a883cc286f0e3426728cb2bc8ed914c414f21))

## [0.45.2](https://github.com/iblai/mentorai/compare/v0.45.1...v0.45.2) (2026-04-08)

### Bug Fixes

- simplify run-name expression ([e3d14bd](https://github.com/iblai/mentorai/commit/e3d14bdbe48a13efcdb410721c37e0eef92f1d13))

## [0.45.1](https://github.com/iblai/mentorai/compare/v0.45.0...v0.45.1) (2026-04-08)

### Bug Fixes

- handle workflow_dispatch in run-name and concurrency group ([a9faeb8](https://github.com/iblai/mentorai/commit/a9faeb8418bef2c9be8bc0155e6ce3d2f2685255))

## [0.45.0](https://github.com/iblai/mentorai/compare/v0.44.8...v0.45.0) (2026-04-08)

### Features

- add spa-pr-validation-new.yml to main for testing ([9cf949f](https://github.com/iblai/mentorai/commit/9cf949fa58da0407cfe5eb07b1f918c53f7b8f55))

## [0.44.8](https://github.com/iblai/mentorai/compare/v0.44.7...v0.44.8) (2026-04-07)

### Bug Fixes

- add check for Schedule Retrain button enabled state in dataset management journey ([bb3b1e2](https://github.com/iblai/mentorai/commit/bb3b1e2dd8e37d4ddc2244c8bc7b25d75b15dcd5))
- **chore:** comment out a use effect that determines the save current tenant flow and not in the tenant provider ([f2d3d2d](https://github.com/iblai/mentorai/commit/f2d3d2de96d83de1569185ee9be63e63f15cca07))
- increase download event timeout in HistoryTab to improve export reliability ([eaee906](https://github.com/iblai/mentorai/commit/eaee90625c48052307325882be991ba8a85b1118))
- increase download event timeout in mentor history tab to enhance export reliability ([6ad3606](https://github.com/iblai/mentorai/commit/6ad360652d2796796f29c75a87277e612db3e4d8))
- update deleteMentor method to use alertdialog for confirmation ([cc5ffa0](https://github.com/iblai/mentorai/commit/cc5ffa0b75109cfd4abacef89932d1cea2328147))
- update sidebar navigation to conditionally set rbacResource based on mentorId ([cd9fd16](https://github.com/iblai/mentorai/commit/cd9fd167f8e4ade215a37408bec9aef46ac9c8f5))

### Refactors

- streamline nav-bar and edit-mentor-modal components to utilize mentor segments ([efc2402](https://github.com/iblai/mentorai/commit/efc2402ba4cda8c328e3f815072dd7acc09fc380))
- update memory management components to use new mentor memory API ([0a93e4f](https://github.com/iblai/mentorai/commit/0a93e4f9429031b31bd260dd1e0f6df31aae2997))

## [0.44.7](https://github.com/iblai/mentorai/compare/v0.44.6...v0.44.7) (2026-04-07)

### Bug Fixes

- close billing modal tab on upgrade button click ([4333887](https://github.com/iblai/mentorai/commit/43338879939e130afd972470d501d3eb82e01ce4))
- close billing modal tab on upgrade button click > test coverage ([de21e58](https://github.com/iblai/mentorai/commit/de21e5803afba839536ff0ed2dccd6afe7268806))

## [0.44.6](https://github.com/iblai/mentorai/compare/v0.44.5...v0.44.6) (2026-04-06)

### Bug Fixes

- memoize middleware map to stabilize AuthProvider cookie sync interval ([3eb1e86](https://github.com/iblai/mentorai/commit/3eb1e8604aafa33058ad45b0976e02e4be662919))

## [0.44.5](https://github.com/iblai/mentorai/compare/v0.44.4...v0.44.5) (2026-04-06)

### Chores

- bump iblai-js to 1.3.5 and set e2e workers to 1 ([e75dff8](https://github.com/iblai/mentorai/commit/e75dff87e81cddd8526b78f1bfd0c50dc80c581d))

## [0.44.4](https://github.com/iblai/mentorai/compare/v0.44.3...v0.44.4) (2026-04-02)

### Styles

- format entire codebase with prettier and update pre-commit hook ([3cd6f15](https://github.com/iblai/mentorai/commit/3cd6f15b2cfa734b7250a395fc08eee3e88fe4c3))

## [0.44.3](https://github.com/iblai/mentorai/compare/v0.44.2...v0.44.3) (2026-04-02)

### Bug Fixes

- **mentor:** adding test coverage ([eaf4842](https://github.com/iblai/mentorai/commit/eaf4842e798f0390b19146a2b05ac9f9fc9dfb11))
- **mentor:** fixes for memory and tests ([4de9071](https://github.com/iblai/mentorai/commit/4de90715ac921a82e6a9d36a8d52803aaf7fe8fa))
- **mentor:** fixes for memory, unit tests ([b3f974c](https://github.com/iblai/mentorai/commit/b3f974c42b1a0343510ed2b724220299320ea972))
- **mentor:** merge conflicts fixes ([8938a07](https://github.com/iblai/mentorai/commit/8938a07b077ad82de81b2bf0ae67598251612824))
- **mentor:** prop for the enable memory in profile dropdown ([9dbbd1f](https://github.com/iblai/mentorai/commit/9dbbd1f9d943fb72652df90031d0711482dd6b21))

## [0.44.2](https://github.com/iblai/mentorai/compare/v0.44.1...v0.44.2) (2026-04-02)

### Chores

- bump iblai-js to 1.3.4, track .npmrc, update .gitignore ([acc8bbb](https://github.com/iblai/mentorai/commit/acc8bbbadf2aaabdbad008d0daeac110009270d4))

## [0.44.1](https://github.com/iblai/mentorai/compare/v0.44.0...v0.44.1) (2026-04-02)

### Chores

- pin all dependency versions and enforce via hook + CI ([0deb73d](https://github.com/iblai/mentorai/commit/0deb73d2b53d4c7282f6574b34a684b5d57689aa))

## [0.44.0](https://github.com/iblai/mentorai/compare/v0.43.0...v0.44.0) (2026-04-01)

### Features

- **chat:** implement screen sharing and voice call modals in canvas view ([d5e3d9b](https://github.com/iblai/mentorai/commit/d5e3d9b2da39a313c9ad719e1d48a9d234b4c27e))
- **e2e:** add journey 35 for voice call and screen share regression tests in canvas view ([1a41cbf](https://github.com/iblai/mentorai/commit/1a41cbf0bf23e7a21ad55e15ffb3e3992fddd2fe))
- **tests:** add tests for voice call and screen sharing modals in mobile canvas view ([29ac899](https://github.com/iblai/mentorai/commit/29ac899aed2a9b9ddade162ea0ba519379106702))
- **voice-call-screen-share:** add new journey tests for voice call and screen share flow ([269dfdf](https://github.com/iblai/mentorai/commit/269dfdf3cb500f02ce2de16b4ed070d2d540f9c8))

### Bug Fixes

- **chat:** add type="button" to ScreenSharingButton to prevent form submission ([af0642f](https://github.com/iblai/mentorai/commit/af0642ff64865f43baad2ac1942e2f8928c44257))

### Refactors

- **e2e:** extract tool and voice call toggles into page-objects ([7901c65](https://github.com/iblai/mentorai/commit/7901c6555e84df7ebc3ca44871a29b0e94206fe0))

### Chores

- **dependencies:** update package versions in pnpm-lock.yaml ([8f85ed7](https://github.com/iblai/mentorai/commit/8f85ed73973df2f06974c101cb13159217b5a8af))
- **deps:** update Playwright and related dependencies ([cb733fb](https://github.com/iblai/mentorai/commit/cb733fb9def380d41a8a2a495e3388166bb8f595))

## [0.43.0](https://github.com/iblai/mentorai/compare/v0.42.0...v0.43.0) (2026-04-01)

### Features

- add playwright-e2e-engineer agent for Playwright E2E testing ([466fc72](https://github.com/iblai/mentorai/commit/466fc7296f4fd76252a206af8e99412a99d82482))
- **dataset:** add CSV resource type to datasets tab in edit mentor modal ([c45115a](https://github.com/iblai/mentorai/commit/c45115a72c5fe975b0349457984168a1c3c68866))
- **e2e:** add CSV file upload tests for chat and dataset management journeys ([0780a68](https://github.com/iblai/mentorai/commit/0780a68d63eaf670c45e1840a5aec864b253c949))
- **playwright:** add test-data.csv for CSV file upload tests and update resource types ([588e41f](https://github.com/iblai/mentorai/commit/588e41f8d92c75496bca64804f3b6c09d71659b0))

### Bug Fixes

- force reinstall tauri-cli to avoid stale rust-cache metadata ([2e0d8f6](https://github.com/iblai/mentorai/commit/2e0d8f6ea2a035c9b1e5dca4048c46ccc4cffe99))
- replace yalc @iblai/iblai-js with registry version 1.0.36 ([561ee2a](https://github.com/iblai/mentorai/commit/561ee2ad4e38dc974c1ae306c046cdc260e427a1))
- update sourceFiles for dataset-management journey to include resource-types.tsx ([9d9b16b](https://github.com/iblai/mentorai/commit/9d9b16b9ec2935b81b3908156a64e5155dc24ba5))
- window.setTimeout replaced with setTimeout ([89c2ae6](https://github.com/iblai/mentorai/commit/89c2ae69f43af7847dae7d23495ef6ca9e12d610))
- window.setTimeout replaced with setTimeout ([9590fa9](https://github.com/iblai/mentorai/commit/9590fa95fce2ae0ddab2b6425416d82d4df50bfc))
- window.setTimeout replaced with setTimeout ([acb9da9](https://github.com/iblai/mentorai/commit/acb9da9871ef2a64aea629f6257724f5629b3e4a))

### Refactors

- **nav-bar:** remove unused import of menuItems in tests ([ca13261](https://github.com/iblai/mentorai/commit/ca132614875ea50660c92734af18989b56b46aba))
- streamline CSV file upload process in dataset management tests ([d7c036e](https://github.com/iblai/mentorai/commit/d7c036e7e54ae8b167fa76a54fac4d3dddcc822b))
- update playwright-e2e-engineer agent description and capabilities ([3d5cc56](https://github.com/iblai/mentorai/commit/3d5cc56b1ee1a393658b7413a3189aabf5cf7484))

### Chores

- **ci:** update pnpm lock file ([ab5f663](https://github.com/iblai/mentorai/commit/ab5f663e8bebb87c02f85820b1488937f4f5cad8))
- update dependencies in pnpm-lock.yaml ([eaf368d](https://github.com/iblai/mentorai/commit/eaf368d89b4d67133a0632f56869218f23cadaf4))
- update dependencies in pnpm-lock.yaml ([8242d18](https://github.com/iblai/mentorai/commit/8242d18942820e5bca8b6eb459fdf97f8fcbcf17))

### Tests

- **add-access-dialog:** enhance focus event handling in search input tests ([24c1eec](https://github.com/iblai/mentorai/commit/24c1eecf98d08df86f1e57e6d7072874f950154f))
- **dataset:** add comprehensive tests for resource types and local file upload modal ([848df2b](https://github.com/iblai/mentorai/commit/848df2b352131387b81b0d7fb2b09a435783b9bf))
- **providers:** add legacyLmsUrl to config mock and update error handler index ([696b0ef](https://github.com/iblai/mentorai/commit/696b0efcf41cc55694ca130cb70305edef1944d3))

## [0.42.0](https://github.com/iblai/mentorai/compare/v0.41.2...v0.42.0) (2026-04-01)

### Features

- add optional NSIS EXE installer output to Windows build workflow ([3dcd340](https://github.com/iblai/mentorai/commit/3dcd340ef80dc46c341ecdbaad273d2ed2e8da81))

## [0.41.2](https://github.com/iblai/mentorai/compare/v0.41.1...v0.41.2) (2026-04-01)

### Performance

- speed up MSIX workflow by using rust-cache and pre-built cargo-binstall ([715abed](https://github.com/iblai/mentorai/commit/715abedc58becc7e9ea21a8208abc0f77c881fa4))

## [0.41.1](https://github.com/iblai/mentorai/compare/v0.41.0...v0.41.1) (2026-03-31)

### Bug Fixes

- guard window access in email redirect for SSR compatibility ([afbbf01](https://github.com/iblai/mentorai/commit/afbbf011cb66fa8cacd8a430b4ccb4eef87292a8))

## [0.41.0](https://github.com/iblai/mentorai/compare/v0.40.3...v0.41.0) (2026-03-31)

### Features

- **copy-mentor:** add functionality to copy mentor without including training data and coverage ([67eccb7](https://github.com/iblai/mentorai/commit/67eccb77ccae5be9c422b74e4217166dc01bacc1))
- **copy-mentor:** expand Copy Mentor journey with additional checkpoints and update coverage metric ([a388ed5](https://github.com/iblai/mentorai/commit/a388ed5ff56d69906c940ee5356581eb276f691c))
- **copy-mentor:** implement Allow Copies toggle and enhance Copy Mentor functionality ([2dc3daf](https://github.com/iblai/mentorai/commit/2dc3daf16e4a32c47b629708aa9f48f57ae0d36a))
- **copy-mentor:** implement Copy Mentor journey with 7 checkpoints and update coverage metrics ([0e48905](https://github.com/iblai/mentorai/commit/0e48905cebd2e6402806d93204cd69d746dcff67))
- **create-mentor:** add CreateMentorPage class and integrate into Copy Mentor journey ([c440d7e](https://github.com/iblai/mentorai/commit/c440d7e35fb2aa34c638cce60099f4d8a385950b))
- **mentor-copy:** add CopyMentorModal component with associated tests ([0d728fc](https://github.com/iblai/mentorai/commit/0d728fc22ad25bf1848fd96edf37e18e80c40b42))
- **playwright:** enhance video reporting and cleanup test results in Makefile ([bedccd0](https://github.com/iblai/mentorai/commit/bedccd0314eaf21cea4c276a0f06e4e9a0bdb355))
- **release:** add Makefile target for versioned releases with tagging ([b1bc902](https://github.com/iblai/mentorai/commit/b1bc902d623a12939c1e87945d310b11a17aeca0))
- **settings-tab:** implement Allow Copies feature with associated tests and update dynamic modal ([f52ea6d](https://github.com/iblai/mentorai/commit/f52ea6db85875f5f07bc5cb2d58948162f8d7338))

### Bug Fixes

- **copy-mentor.spec:** improve visibility check for destination tenant combobox in Copy Mentor ([1260e14](https://github.com/iblai/mentorai/commit/1260e143e740e86581d8d97f05cf47aa36a4e6d6))
- **copy-mentor:** add gap class to DialogFooter for improved layout ([b563453](https://github.com/iblai/mentorai/commit/b5634539d4061d984c686660bfdb5c6634466e85))
- **copy-mentor:** update source file path in coverage documentation for accuracy ([1c96f86](https://github.com/iblai/mentorai/commit/1c96f86a281e3ed9b8b20311182ba7921dc85284))
- **copy-mentor:** update success toast message to remove ellipsis ([bf0804f](https://github.com/iblai/mentorai/commit/bf0804fdf40843a26c7f8a28d03552badc17ce25))
- **create-mentor:** update name input visibility check to be enabled with extended timeout ([65e6dc0](https://github.com/iblai/mentorai/commit/65e6dc0c0e29823b89b85cf93bbed444aad7ed9c))
- **edit-mentor-modal:** standardize modal title to 'Edit Mentor' ([7f7acfc](https://github.com/iblai/mentorai/commit/7f7acfc903d294b6d6bc0f066eb9a3a603cdf696))
- **settings-tab.test:** specify return type for mockUsername function in CopyMentorModal tests ([b381a92](https://github.com/iblai/mentorai/commit/b381a923e13ee6cc57ead0bb1e80754d449ce31f))
- **settings-tab.test:** update LTI Accessible toggle text for consistency in tests ([b4d8da0](https://github.com/iblai/mentorai/commit/b4d8da096a98f46be92866b19cf9b347a8a39acd))

### Refactors

- **copy-mentor-modal:** enhance tenant handling during mentor copy process ([2e3e129](https://github.com/iblai/mentorai/commit/2e3e129b45784269407a5b34eee54a8cd2f8b41e))
- **copy-mentor.spec:** remove unused dialog handling functions and cleanup code ([52a5e01](https://github.com/iblai/mentorai/commit/52a5e01af63c079bb30c83b83d5dbffbcae5a0d1))
- **copy-mentor:** simplify modal stack handling in CopyMentorModal component ([a595ca6](https://github.com/iblai/mentorai/commit/a595ca6319c4c4a5f349eeb864be487ea5d28c89))
- **copy-mentor:** update dataset verification method to use navigateToTab for clarity ([38e8c3a](https://github.com/iblai/mentorai/commit/38e8c3ace44704ef6e38e955f0d9464c6fd11f84))
- **settings-tab.test:** replace inline modal mocks with named functions for better readability ([d29b196](https://github.com/iblai/mentorai/commit/d29b196c3faca9324352a8233d765e27e942d140))

### Chores

- add Prettier configuration and ignore file for code formatting ([e192b83](https://github.com/iblai/mentorai/commit/e192b834eda7c7cd811cce18bc2ebad047916ebc))

### Tests

- **apple-restriction-modal:** enhance tests for pricing link interactions and Tauri app behavior ([7d9f3ba](https://github.com/iblai/mentorai/commit/7d9f3ba193e50b9a927ed15d6bc89bd4b9f672c9))
- **edit-mentor-modal:** update test to reflect standardized modal title 'Edit Mentor' ([103db66](https://github.com/iblai/mentorai/commit/103db66e16739f8ea1b742ae8efdd5b0ae279d14))
- **settings-tab:** add error handling test for missing username in CopyMentorModal ([b2da8a4](https://github.com/iblai/mentorai/commit/b2da8a41378afb774e44341d08e5c0b1c23af220))
- **settings-tab:** add Playwright tests for Copy Mentor functionality in settings tab ([461a60b](https://github.com/iblai/mentorai/commit/461a60ba2c562e28929b4af16803c18301af9f8f))
- **use-os:** mock isTauriApp in use-os tests for accurate platform detection ([102f0d7](https://github.com/iblai/mentorai/commit/102f0d7779a3236e90641ea3cf0ea419f4354a03))

## [0.40.3](https://github.com/iblai/mentorai/compare/v0.40.2...v0.40.3) (2026-03-31)

### Bug Fixes

- open pricing link in system browser via Tauri opener plugin ([db6f010](https://github.com/iblai/mentorai/commit/db6f010fb832ba0164f1cde5fc108f9e50404d02))

## [0.40.2](https://github.com/iblai/mentorai/compare/v0.40.1...v0.40.2) (2026-03-31)

### Bug Fixes

- init tauri OS plugin and update apple restriction modal ([fd72a30](https://github.com/iblai/mentorai/commit/fd72a3029cb5cab8c8cf14b3a9967d76d5feae72))

## [0.40.1](https://github.com/iblai/mentorai/compare/v0.40.0...v0.40.1) (2026-03-30)

### Chores

- add debug logging to useOS hook ([5e9b4d6](https://github.com/iblai/mentorai/commit/5e9b4d609f4566e450c84616fd5d57807f8dd018))

## [0.40.0](https://github.com/iblai/mentorai/compare/v0.39.2...v0.40.0) (2026-03-30)

### Features

- ios restiction message modal feature ([e7f44d5](https://github.com/iblai/mentorai/commit/e7f44d5ed82bcbcfb4d674fbfee61597a36e2846))
- ios restiction message modal feature > pnpm lock update ([f7699b0](https://github.com/iblai/mentorai/commit/f7699b0b152772d764341f9a699bf404f4692eff))
- ios restiction message modal feature > test coverage ([9356132](https://github.com/iblai/mentorai/commit/93561324369fec93661e01669e2cd50c6d57cd30))
- ios restriction on progress ([c91bcaf](https://github.com/iblai/mentorai/commit/c91bcafb7e7eed65a66d60a6d7c3245c5e51d713))
- ios restriction on progress ([9c3637b](https://github.com/iblai/mentorai/commit/9c3637b4e49b51ce74ce0c5cf633d3a6a98a6954))

### Bug Fixes

- regenerate app icons, fix fetch interceptor crash, fix iOS bundle validation ([37e75d3](https://github.com/iblai/mentorai/commit/37e75d380f665bd289e96adffea263186ab10a94))
- restore useOS isTauriApp guard and bump iblai-js to 1.1.9 ([9bd8fd4](https://github.com/iblai/mentorai/commit/9bd8fd4886eb4fc16845f393601073e192d1deb8))

### Chores

- add release-it as devDependency ([8776c87](https://github.com/iblai/mentorai/commit/8776c87e5988bb163f2e3a69a1e741f71070e86b))
- bump package version to patch ([2fd6e7a](https://github.com/iblai/mentorai/commit/2fd6e7aacb9f3698ac3073c6292ebed5952a9338))

## [0.39.2](https://github.com/iblai/mentorai/compare/v0.39.0...v0.39.2) (2026-03-30)

### Chores

- release 0.39.1 ([7a91886](https://github.com/iblai/mentorai/commit/7a9188683ba9db3b7e889fccabf7705b3e65a1ec))

## [0.39.1]

- bump iblai-js version to 1.1.9

## [0.39.0](https://github.com/iblai/mentorai/compare/v0.38.2...v0.39.0) (2026-03-30)

### Features

- add explore page layout component ([9fa63b8](https://github.com/iblai/mentorai/commit/9fa63b8165cdd0142e3b66f0142ff0cae93774d3))
- add navigation function to tenant explore page and implement E2E tests for non-admin and admin ([db1617b](https://github.com/iblai/mentorai/commit/db1617b82507fea448aabe039bc5159005296dba))
- add new chat and workflows buttons to sidebar ([37df152](https://github.com/iblai/mentorai/commit/37df152d9605a1cc42e9e6b17f661eb4a9895ad7))
- add notifications layout component ([91b9aab](https://github.com/iblai/mentorai/commit/91b9aab529aea98868cc23cf61a2d59f852f9809))
- update E2E coverage for Tenant Explore Page with new checkpoints ([6129059](https://github.com/iblai/mentorai/commit/6129059a647144df9db656c70171161e5e9b105e))

### Bug Fixes

- add explore and notifications layout files to skip coverage check ([6dc8d3c](https://github.com/iblai/mentorai/commit/6dc8d3c963eed2ec92551da47c9f9d7a39409b89))
- add skip condition to mentor public settings query ([813f1c8](https://github.com/iblai/mentorai/commit/813f1c896863691fdbfaaab391ecaf1212e3b4dc))
- prevent navigation to workflows without a selected mentor ([ec0dbe9](https://github.com/iblai/mentorai/commit/ec0dbe919a9fc0e9739198ae695db394f3435e31))
- update tenant explore page checkpoints for admin functionality ([316fce5](https://github.com/iblai/mentorai/commit/316fce5a1b7330075ab1e71b8e4e88b1ef3b2a2f))

### Tests

- add unit tests for NotificationsLayout component ([677bb24](https://github.com/iblai/mentorai/commit/677bb24809e8cac192e780048f0943eb77a2a12c))

## [0.38.2](https://github.com/iblai/mentorai/compare/v0.38.0...v0.38.2) (2026-03-30)

### Chores

- release 0.38.1 ([d7b8a06](https://github.com/iblai/mentorai/commit/d7b8a061bf1bbdb2f549fab3300c78229422cbe4))
- release 0.38.1 ([51adbe4](https://github.com/iblai/mentorai/commit/51adbe41aa7b021423ea08c46c1cfa2586f1f5af))

## [0.38.1]

- fix(web-containers): profile > basic > validation needed for fullname field

## [0.38.0](https://github.com/iblai/mentorai/compare/v0.37.2...v0.38.0) (2026-03-30)

### Features

- ios restiction message modal feature ([6d910d8](https://github.com/iblai/mentorai/commit/6d910d88cde11beb83f3cc8bc412ceec8691c76b))
- ios restiction message modal feature > pnpm lock update ([c63f432](https://github.com/iblai/mentorai/commit/c63f4322d4aea72744b0aed0e7e14238d9a564f6))
- ios restiction message modal feature > test coverage ([4c25605](https://github.com/iblai/mentorai/commit/4c256059ed30ac5aa6866de13d284812fd4c1fdb))
- ios restriction on progress ([03358a4](https://github.com/iblai/mentorai/commit/03358a4a495a3f3da4c2ff9f1f6fd6b98063f9f4))
- ios restriction on progress ([e5a781f](https://github.com/iblai/mentorai/commit/e5a781f532b02c155afce61c011d1f617fd0584b))

### Chores

- bump @iblai/iblai-js to 1.1.7 ([6884d9c](https://github.com/iblai/mentorai/commit/6884d9c34fbefa205dd12caa4e48928a6e2b6a92))
- use localhost for tauri dev instead of org env ([62377c5](https://github.com/iblai/mentorai/commit/62377c5581031d3868ee80a92b29eada40cbdb02))

## [0.37.2](https://github.com/iblai/mentorai/compare/v0.37.1...v0.37.2) (2026-03-30)

### Chores

- switch Dependabot to grouped updates to reduce PR noise ([5b50d13](https://github.com/iblai/mentorai/commit/5b50d13b8e5ad4b2113377215dc757ee28ca5866))

## [0.37.1](https://github.com/iblai/mentorai/compare/v0.37.0...v0.37.1) (2026-03-30)

### Bug Fixes

- **e2e:** replace non-existent .react-flow selectors with actual DOM selectors ([8e465ac](https://github.com/iblai/mentorai/commit/8e465ac062156996c9007a14b9809b2e4e54a9bf))

## [0.37.0](https://github.com/iblai/mentorai/compare/v0.36.13...v0.37.0) (2026-03-30)

### Features

- **tauri:** add os plugin and fix e2e auth test ([88cba0d](https://github.com/iblai/mentorai/commit/88cba0d91628575ea6b989861e5c75c3221cdb46))

### Bug Fixes

- add chunk-retry coverage exclusion and headers test ([ad58cfc](https://github.com/iblai/mentorai/commit/ad58cfc93ddb66dd13acd8df1f059c371b3fa0f8))
- add webpack-level chunk retry and cache headers to prevent ChunkLoadError ([db293fc](https://github.com/iblai/mentorai/commit/db293fcdac0c3cf7296b195258d3608da1be973f))

## [0.36.13](https://github.com/iblai/mentorai/compare/v0.36.12...v0.36.13) (2026-03-30)

### Bug Fixes

- **ci:** add release-it devDep, fix node version; skip custom domain check on mentor origin ([118bfa7](https://github.com/iblai/mentorai/commit/118bfa70d18f82eadf9e38656cac11eeba266c5b))
- **ci:** disable husky hooks in release workflow to prevent OOM on CI ([50aa7ed](https://github.com/iblai/mentorai/commit/50aa7edf37eab3d0553c8a3ac9ed2544323e7758))
- **e2e:** increase timeout and re-enable Safari browser tests ([4cc718d](https://github.com/iblai/mentorai/commit/4cc718d61e02cffd32f5eb1189683dd5fc61c7b3))

### Chores

- add Dependabot configuration for dependency and security updates ([7eee7cf](https://github.com/iblai/mentorai/commit/7eee7cfadf540dfcd2ff988836228a83f82e35b2))
- **release:** v0.36.12 ([2c9fb64](https://github.com/iblai/mentorai/commit/2c9fb6475f28904b0f1e87e28dea87db38c86012))

- fix(ci): disable husky hooks in release workflow to prevent OOM on CI (50aa7ed)
- fix(ci): add release-it devDep, fix node version; skip custom domain check on mentor origin (118bfa7)
- fix(e2e): increase timeout and re-enable Safari browser tests (4cc718d)

## [0.36.12]

- iblai-js bump version to 1.1.6

## [0.36.11]

- ⁠Fixed chat height when empty
- Fixed welcome proactive messages in iframed anonymous mentors

## [0.36.10]

- chore(iblai-js): bump version of iblai-js to 1.1.5

## [0.36.9]

- chore(iblai-js): bump version of iblai-js to 1.1.1

## [0.36.8]

- chore(iblai-js): bump version of iblai-js to 1.1.0
- re-introduce legacy lms url and pass to data layer initialization

## [0.36.7]

- Add `hide-navbar` query param to hide the navbar in both embed and non-embed modes

## [0.36.6]

- Always show New Chat in mentor dropdown for non-admin users
- fix: update condition to call disclaimers when a user accesses the mentor with a shareable link
- tests: add playwright tests for the shareable link flow with disclaimers

## [0.36.5]

- Update logo to use dm url instead of axd url

## [0.36.4]

- NEXT_IMAGE_PATTERNS updated in github variables with new unified domain

## [0.36.3]

- bump iblai-js version to 1.0.36
- fix: use env-based git config for HTTPS rewrite in Docker build

## [0.36.2]

- bump version to 0.36.2

## [0.36.1]

- bump version to 0.36.1

## [0.36.0]

- iblai-js package version updated to 1.0.35
- feat: account deletion component integrated
- feat: mentor access > updated adding/updating user to sync with rbac & toggle manual/auto mode
- feat: mentor access > chat role added
- feat: mentor access > add groups field added

## [0.35.16]

- feat: derive lmsUrl, dmUrl, axdUrl from NEXT_PUBLIC_PLATFORM_BASE_DOMAIN when API base URL is unset
- default NEXT_PUBLIC_PLATFORM_BASE_DOMAIN to iblai.app

## [0.35.15]

- replaces multidomain use for different service with single api base domain

## [0.35.14]

- trigger-docker-build.yml: Pass next_image_patterns: ${{ vars.NEXT_IMAGE_PATTERNS }} as input to the reusable workflow
- next.config.ts: Treat empty string as unset so defaults always kick in as a safety net

## [0.35.13]

- fix: chat history > source payload passed to reports download hook
- feat: report download page calling AnalyticsReportDownload implemented
- feat: report download page calling AnalyticsReportDownload > playwright tests coverage
- iblai-js bump version to 1.0.24

## [0.35.12]

- bump iblai-js version to 1.0.23
- disable sending of message if session Id is not found

## [0.35.11]

- bump Update ibai-js version to 1.0.22

## [0.35.10]

- fix: analytics and billing issues fixed
- bump Update ibai-js version to 1.0.19

## [0.35.9]

- Fixes https://github.com/iblai/iblai-platform/issues/283
- https://github.com/user-attachments/assets/d0069dcf-5ef4-4ec5-abd7-1dba1a735c34
- fix(mentor): llm image issue on explore when swtiching to community mentors
- Fixes https://github.com/iblai/iblai-platform/issues/472
- Add RBAC permissions to MCP list
- bump iblai-js sdk version to 1.0.16

## [0.35.8]

- Fixes https://github.com/iblai/iblai-platform/issues/447
- Fixes https://github.com/iblai/iblai-platform/issues/450
- https://github.com/user-attachments/assets/b1b46059-bbae-4a50-b224-6db5b0268622
- Clicking the sidebar buttons navigates user to the auth spa
- Fixes https://github.com/iblai/iblai-platform/issues/298
- fix(mentor): student mode seeing billing tab fixed
- fix(mentor): account component showing on non admin mode fixed

## [0.35.7]

- fix(auth): extract tenant key from redirectPath matching /platform/<tenantKey>/<mentorId> pattern for cookie shortcut redirect

## [0.35.6]

- fix(auth): prevent redirect loops and properly handle redirect-path across SPAs
- fix(auth): skip Authorization header on password reset endpoint
- fix(mentor): add onAuthFailure handler to TenantProvider for custom domain access errors
- fix(mentor): fix semicolon syntax in embed code template

## [0.35.5]

- feat(mentor): ecommerce update implemented v2
- Fixes https://github.com/iblai/iblai-platform/issues/295
- Fixes https://github.com/iblai/iblai-platform/issues/306
- Fixes https://github.com/iblai/iblai-platform/issues/319
- Fixes https://github.com/iblai/iblai-platform/issues/486

## [0.35.4]

- feat(mentor): resync status with lost window opener via event source capture
- fix(mentor): sync mic and mentor audio state when toggled from PIP window
- fix(mentor): remove redundant mic mute handler from screensharing status listener
- fix(mentor): only render pinned messages for the current mentor
- feat(mentor): custom OAuth MCP connector with auth scope support
- fix(mentor): MCP endpoints fixed for connections and custom header
- feat(web-containers): analytics transcript coverage and session_id query param support
- fix(mentor): explore lack of clarity bug fixed
- feat(mentor): ecommerce update implemented
- Closes https://github.com/iblai/ibl-web-frontend/issues/1123
- Closes https://github.com/iblai/iblai-platform/issues/411
- Closes https://github.com/iblai/iblai-platform/issues/410
- Closes https://github.com/iblai/ibl-web-frontend/issues/1136
- Fixes https://github.com/iblai/iblai-platform/issues/484
- Fixes https://github.com/iblai/iblai-platform/issues/295
- Fixes https://github.com/iblai/iblai-platform/issues/306
- Fixes https://github.com/iblai/iblai-platform/issues/301
- Fixes https://github.com/iblai/iblai-platform/issues/305
- fix(skills): course outline display issue fixed
- chore: update api-ai and api-core packages

## [0.35.3]

- fix(mentor): refetch chats when screensharing stops (iframe and non-iframe)

## [0.35.2]

- fix(mentor): include sessionId in iframe screenshare and voicecall messages
- feat(web-containers): billing tab > subscription details added https://github.com/iblai/iblai-platform/issues/102
- https://www.loom.com/share/37a7d3408b5544e38a4fee84c799f406
- Fixes #1291
- https://github.com/user-attachments/assets/373f293b-da67-4cdb-bfdc-23388f10bd78
- feat(mentor): explore > redirect to auth on clicking create mentor when not logged in
- feat(mentor): explore > unit tests coverage for overall explore feature components
- https://www.loom.com/share/593119004c9745fa9e0b5d1cd46d44c5
- Fixes #331
- https://github.com/user-attachments/assets/58e91ec7-5ef8-404b-8a25-4c8ad752d31a
- Fixes https://github.com/iblai/iblai-platform/issues/9
- https://github.com/user-attachments/assets/ea10ffce-9afb-4d8a-853c-49fbe0fb0ac5
- Fixes https://github.com/iblai/iblai-platform/issues/11
- https://github.com/user-attachments/assets/703b2087-fc9a-434a-b30c-a6187132954f
- Fixes https://github.com/iblai/iblai-platform/issues/15
- fix(web-containers): notifications content with variables fixed
- Feat/playwright/setup credential per browser
- Fixes #1390
- Fixes https://github.com/iblai/iblai-platform/issues/193
- Added featured toggle to mentor settings tab.
- Fixed mentor feature toggle in settings modal.
- Added mentor feature filter in the mentor explore page.
- feat(skills): course advanced settings feature implemented
- feat(skills): program metadata settings implemented
- feat(skills): appropriate playwright & unit tests coverage in

## [0.35.1]

- feat(mentor): add PIP audio controls, stop sharing button, and message-based mute
- Fixes https://github.com/iblai/iblai-platform/issues/106
- feat(web-containers): billing tab > subscription details added https://github.com/iblai/iblai-platform/issues/102
- https://www.loom.com/share/37a7d3408b5544e38a4fee84c799f406
- Fixes #1291
- https://github.com/user-attachments/assets/373f293b-da67-4cdb-bfdc-23388f10bd78
- Fixes #1268
- https://github.com/user-attachments/assets/a7ac3351-55d5-415e-9475-6eddbb2bc5a5
- New Datasets UI
- Fixes #1045
- https://github.com/user-attachments/assets/d69cc24d-f993-44f3-a950-9f0a4943f123
- Fixes https://github.com/iblai/iblai-platform/issues/19
- feat(web-containers): billing tab > subscription details added https://github.com/iblai/iblai-platform/issues/102
- https://www.loom.com/share/37a7d3408b5544e38a4fee84c799f406
- Fixes #1291
- https://github.com/user-attachments/assets/373f293b-da67-4cdb-bfdc-23388f10bd78
- feat(web-containers): billing tab > subscription details added https://github.com/iblai/iblai-platform/issues/102
- https://www.loom.com/share/37a7d3408b5544e38a4fee84c799f406
- Fixes #1291
- https://github.com/user-attachments/assets/373f293b-da67-4cdb-bfdc-23388f10bd78

## [0.35.0]

- fix(mentor): hide initial loader on all pages that bypass MentorProvider (error pages, shared chats, OAuth callbacks, uploads, explore, notifications, etc.)
- Fix/mentor/171
- Feat/web containers/notification human support template
- fix(mentor): fix ssr issue
- Fixes https://github.com/iblai/iblai-platform/issues/139
- Fixes https://github.com/iblai/iblai-platform/issues/198
- Fixes https://github.com/iblai/iblai-platform/issues/148
- Fixes https://github.com/iblai/iblai-platform/issues/130
- feat(web-containers): combining recommendation reports now works with metadata instead of env flags https://github.com/iblai/ibl-web-frontend/issues/1402
- Hide screensharing if the browser does not support it. Fixes https://github.com/iblai/iblai-platform/issues/120
- Fixes https://github.com/iblai/iblai-platform/issues/131
- Fixes https://github.com/iblai/iblai-platform/issues/10
- Added mentor unique ID to the settings tab. Fixes #1280

## [0.34.5]

- fix(mentor): embed > advanced JS validator untightened security wise

## [0.34.4]

- fix(mentor): allow auth redirect to login.iblai.app in Tauri webview navigation
- fix(mentor): use separate bundle ID for macOS (ai.ibl.mentorai.macos) for App Store
- refactor(mentor): remove non-functional "Go Back" button from PIP and popup windows
- feat(mentor): add instruction banner in PIP for popup screen sharing sessions

## [0.34.3]

- fix(mentor): use postMessage for opener window focus to fix browser security restrictions
- feat(mentor): configure macOS App Store deployment with entitlements and signing
- chore(mentor): add /release command for automated release branch creation
- fix(mentor): explore page title issue on mobile fixed https://github.com/iblai/iblai-platform/issues/119

## [0.34.2]

- fix(mentor): explore > created by community sync issue fixed
- feat(web-containers): profile dropdown > truncate tenant name so we have one line
- fix(web-containers): analytics > different dates display issue fixed
- feat(web-containers): data reports > polling mechanism optimized to reduce calls
- feat(web-containers): data reports > csv deletion improved to show row fading out
- Fix/mentor/168
- Feat/web containers/profile dropdown truncate to allow one line
- feat(mentor): add Go Back button to blocking overlay and PIP window for returning to opener window
- fix(mentor): use text streams (lk.chat topic) for PIP chat to communicate with LiveKit Agents 1.0
- fix(mentor): update test mocks for live-kit-screen-sharing and ai-message-share components
- chore(mentor): remove unused @ts-expect-error directives for custom_javascript

## [0.34.1]

- feat(mentor): add mute command handling to useScreenSharing hook for MENTOR:SCREENSHARING_MUTE message

## [0.34.0]

- feat(mentor): add audio status bar to PIP window with speaking indicator, mute button, and privacy warning
- feat(mentor): add mute command handling for screen sharing via MENTOR:SCREENSHARING_MUTE message
- fix(auth): update spinner component to use Lucide Loader2 icon matching mentor app
- fix(mentor): add missing livekit-client exports (RoomEvent, ConnectionState, Track) to test mocks

## [0.33.0]

- feat(mentor): picture in picture mode implementation with screen sharing
- feat(mentor): Advanced JS feature implemented related to mentor embed #1444
- feat(mentor): explore contents not showcasing main mentors on new users until metadata toggle
- fix(mentor): access tab not returning all users fixed
- Updated the dropdown menu items RBAC list and permissions list to be in sync with the tab items.
- Updated the create session endpoint to take in the username
- Hide the new chat button when a user does not have chat permission. Disable the textarea when the user does not have chat permissions.

## [0.32.5]

- Closes #1580 and also remove pooling for the artifacts version api call

## [0.32.4]

- Fixes responsiveness issues for the canvas toggle, header toolbar, versions and outside/inside buttons when resizing the window in canvas state

## [0.32.3]

- Closes https://github.com/iblai/ibl-web-frontend/issues/1573
- Fixes artifact id
- Retries for the artifact versions api
- Artifacts version updates fixed to not have extra version for partial or full update
- Rich text editor to keep the cursor position once content is updated
- Code canvas removed for now to use the simple canvas with code preview
- Canvas only visible for the tenant admin/ all users from the env var of NEXT_PUBLIC_CANVAS_ADMIN_ONLY default to true
- Test files updated accordingly

## [0.32.2]

- Add detailed OAuth debug logging with visual status indicators (✅✓❌⚠️)
- Add `get_oauth_debug_log` Tauri command to fetch detailed Safari ViewController logs
- Enhance OAuth flow logging to track Safari ViewController creation and presentation
- Update debug banner to display last 10 log entries with color-coding
- Clear log file on each OAuth attempt for fresh debugging session

## [0.32.1]

- Add token to query param when switching tenantds

## [0.32.0]

- Add internationalization module
- Add sso-login-complete path to replace sso-login for completing sso
- fix(mentor): explore > show mentor results directly on search
- Fixed file upload rendering on refresh.
- Implement comprehensive Canvas artifact editor for document creation and editing
- Add rich text editing with TipTap editor (bold, italic, headings, code, quote, undo/redo)
- Add code canvas component with syntax highlighting for Python and other languages
- Implement real-time streaming content handling for AI-generated artifacts
- Add version history navigation with previous/next version support and restore functionality
- Implement auto-save with debouncing and save state tracking (idle/saving/saved/error)
- Add export capabilities for PDF, DOCX, and Markdown formats
- Implement text selection highlighting with "Ask Anything" popup for partial artifact updates
- Add canvas controls for content modification (length, reading level, polish)
- Implement canvas-chat integration with automatic artifact context in messages
- Add canvas message preview component in chat with "Open Canvas" button
- Add artifact rename dialog functionality
- Add canvas hooks for version navigation, chat integration, and context-aware message sending
- Add canvas utilities for markdown/HTML conversion and content processing
- Add 95% test coverage for chat and canvas components
- Add comprehensive Playwright E2E tests for canvas feature

## [0.31.15]

- Updated chat routing to use local LLM when toggle enabled (online or offline)
- Removed offline-only restriction from local LLM routing in use-chat-v2.ts
- Added image caching support with base64 encoding for binary data
- Updated caching logic to detect and cache images from S3, Gravatar, etc.
- Fixed Local LLM toggle enable/disable logic for Foundry and Ollama
- Removed offline mode restriction from Advanced Settings tab visibility
- Added base64 dependency for proper binary data handling

## [0.31.14]

- Support for npu models offline

## [0.31.13]

- foundry cli support

## [0.31.12]

- offline support skip sstup providers

## [0.31.11]

- offline support fix with https
  Mentor
- #1401 fixed: fix(mentor): google/onedrive/drive shouldn't display toast notification error when not creds not found
- fix(mentor): failing test due to getTenantKey on use-mentor-time-tracking hook fixed
- feat(web-containers): help center switch feature implemented #1476
- fix(mentor): notifications toast not displaying fixed by updating sonner package version #1413
- feat(web-containers): notifications validation not firing after fulfilled requirements fixed #1412
- fix(web-containers): notifications preview on inbox being empty fixed
- fix(mentor): islocalllmenabled typecheck issue fixed
- feat(web-containers): add source code editor mode to html editor feature
- feat(web-containers):resets edit template dialog form fields on close
- fix(mentor): ignore billing tab check endpoint /customer-portal when stripe is disabled

## [0.31.10]

- Adds mentor unique id to chat history filter endpoint

## [0.31.9]

- Fix rbac related issues with generating redirect tokens and chat history filtering|export
- Added error logging to RTK layer
- Made parts of the chat textarea match new Vercel version
- Fixed time tracking warning message on tenant key
- Fixed refreshing of chat messages for chats with reasoning models

## [0.31.8]

- Adds mentor unique id to chat history filter endpoint

## [0.31.7]

- Fix rbac related issues with generating redirect tokens and chat history filtering|export
- Added error logging to RTK layer
- Made parts of the chat textarea match new Vercel version
- Fixed time tracking warning message on tenant key
- Fixed refreshing of chat messages for chats with reasoning models

## [0.31.6]

- force runtime node in dockerfile to 25.3.0

## [0.31.5]

- force node 25.3.0 use to fix ALS vulnerability

## [0.31.4]

- Better manage offline support
- Fix ollama chat from prod due to https -> http

## [0.31.3]

- Remove download progress in windows and manage offline support
- Remove raw Markdown from error responses.
- Remove RBAC permission from the user agreement.
- Allow user scroll on the MCP card UI

## [0.31.2]

- remove tenants from local storage in sso-login path

## [0.31.1]

- fix(web-utils): is_advertising wrong logic injection on tenant provider fixed
- feat(web-utils): is_enterprise flag added to current tenant data
- feat(mentor): ecommerce not activated when is_enterprise flag is set to true
- feat(mentor): is_enterprise logic tests coverage in

## [0.31.0]

- chore: offline access with ollama and phi model 3 when in tauri web wrapper
- fix: https://github.com/iblai/ibl-web-frontend/issues/1158
- fix: https://github.com/iblai/ibl-web-frontend/issues/1299
- fix: https://github.com/iblai/ibl-web-frontend/issues/1264
- fix: https://github.com/iblai/ibl-web-frontend/issues/1207
- fix: https://github.com/iblai/ibl-web-frontend/issues/1300
- fix: https://github.com/iblai/ibl-web-frontend/issues/981
- fix: https://github.com/iblai/ibl-web-frontend/issues/984
- fix: https://github.com/iblai/ibl-web-frontend/issues/992
- fix: https://github.com/iblai/ibl-web-frontend/issues/1023
- fix: https://github.com/iblai/ibl-web-frontend/issues/933
- fix: https://github.com/iblai/ibl-web-frontend/issues/970
- fix: https://github.com/iblai/ibl-web-frontend/issues/1149
- fix(web-containers): use-tauri hook typecheck issue fixed
- fix(playwright): improve explore tests
- fix(mentor): service worker provider typecheck issue fixed

## [0.30.4]

- feat(web-containers): advanced tenant css implemented under advanced settings
- Fix: Add mentor-specific memory filter endpoint
- Commented out viewer and chat roles from the Access tab feature as they are not yet properly functional backend-wise. Only the editor role remains active for now.

## [0.30.3]

- Platform level rbac implementations and customizations

## [0.30.2]

- chore(mentor): replace Brain icon with Archive icon in multiple components for Memory
- fix(web-containers): prevent cursor jumps during internal updates
- fix(mentor): improve popup handling for Google authentication flow. Now the pop-up is considered a user event.
- feat(mentor): explore v2 UI implemented
- feat(mentor): explore v2 > star/unstar feature implemented
- feat(mentor): explore v2 > rbac wrapping on create custom mentor
- feat(mentor): explore v2 > overall search & filtering implemented
- feat(playwright): explore v2 > full coverage on feature

## [0.30.1]

- clear user cookie values not only when logout is forced but also when mentor is in iframe

## [0.30.0]

- refactor mentor, auth and tenant provider. allow them to skip for sso login and version urls
- proper cookie and local storage clearing on sso login complete

## [0.29.0]

- implement share chat functionality while maintain tenant and mentor shared chat came from
- implement session caching for recent messages

## [0.28.5]

- show the share chat option even for logged out users
- fix the share chat functionality to allow seeing chats when logged out and when logged into another tenant the chats weren't shared in

## [0.28.4]

- replace nextjs favicon with ibl favicon

## [0.28.3]

- chore(mentor): clear session when screen sharing and voice call will be opened up on a new tab

## [0.28.2]

- fix(mentor): runtime error on embed tab
- fix(mentor): sending proactive prompt multiple times in embed

## [0.28.1]

- fix(mentor): remove weclomenewchat component when first message is from assistant
- chore(web-utils): if app is in iframe and requested tenant is not amongst user tenants, redirect

## [0.28.0]

- ensure proactive prompts are not sent when a new session is not created
- updates maxretries to 10 in making api calls

## [0.27.0]

- implement comprehensive MCP (Model Context Protocol) connector management system
- add MCP connector dialog for creating and editing connectors with image upload support
- support multiple transport types (SSE, WebSocket, Streamable HTTP) for MCP connectors
- implement authentication methods for MCP connectors (no-auth, API key with Bearer/Basic/Token/OAuth)
- add featured connectors section with OAuth2 integration for services like Github
- add connect/disconnect functionality for OAuth-based MCP services
- implement filtering by search, date range, and transport type for MCP connectors
- implement toggle switches to activate/deactivate MCP connectors per mentor
- implement automatic tool_slugs and can_use_tools management when toggling MCP connectors

## [0.26.9]

- fix(mentor): no stringification during set item in storage service

## [0.26.8]

- Fix wrong jwt token access in web-utils

## [0.26.7]

- Enables cross context sharing across popup window for mentor AI
- Add console.error logs to the iblFetchBaseQuery function in the mentor app

## [0.26.6]

- Fixed mentor navigation from the explore mentors section
- Fix api creation time expiration bug
- Reduce the size of the scroll-to-bottom button on the chat interface
- Fix memory tab to refetch memory after deletion and creation.
- Fix memory tab fetch to use mentor id filter.
- Improve LLM switch error handling
- Fix scroll overflow in the mentor settings modal
- Fix project creation
- Fix(web-containers): non focusable search fields on catalog invite feature due to popover fixed
- Fix(playwright): existing mentor tests suites related to invite made shared feature
- Fix(playwright): playwright tests for whole invitation feature on skills implemented
- Fix(mentor): access tab role update user list search scrolling issue fix replacing popover UI with normal list view

## [0.26.5]

- feat(mentor): adds a data handler to parse ibl-data as a query param and fill up localstorage for authentication
- Remove the propagation issue when removing the mentor
- Fix navigation within the projects
- Ensure mentor switching search param is not added if user is navigating to the same mentor
- Add more context in the error messages. Tenant Key, Mentor Id, Username, Session Id
- Added new chat button in embed mode
- Added mentor logo in embed mode
- Clicking the mentor avatar on the nav-bar starts a new chat

## [0.26.4]

- fix(mentor): add visiting tenant in tenant provider

## [0.26.3]

- fix(mentor): viewable anyone access failing

## [0.26.2]

- feat(web-containers): added display_slide_panel_logo & authorize_only_password_login fields to Authentication customization setting

## [0.26.1]

- fix(rbac): get public settings for requested mentor if mentor is saved in tenant metadata without db ID
- fix(chat): ensures that during session persistence, only hides the first proactive prompt message if it is of type "ai"

## [0.26.0]

- feat(web-utils): updated pricing page endpoint to send source_platform_key payload
- fix(mentor): correct display of 'Access' settings base for admins-only
- fix(mentor): cross mentor session persistence conflicting. Saved sessions in the local storage now an object with the mentor as key and session id as value
- feat(mentor): mentor provider is now aware of mentor switches to allow fetching of new mentor rbac settings
- feat(mentor): moved from Sentry capture to console.error logs
- fix(mentor): dynamically change the position of accessibility button
- fix(mentor): fix chat history export time range format
- fix(mentor): add optional image description when training image dataset
- fix(mentor): add settings to control the visibility of the attachment, voice record and voice call buttons in-app separating the control from the embed settings.

## [0.25.1]

- chore(mentor): implements voice call and screensharing on a seperate tab
- fix(mentor): issue with image generation due to session persistence

## [0.25.0]

- chore(mentor): session persistence across refreshes
- feat(mentor): rbac use show_settings to display mentor settings dropdown
- feat(web-containers): added favicon assets upload to auth customization advanced settings
- feat(skills): updating skillsAI metatitle platform name instead
- feat(skills): authentication tenant customized favicon now appears on the skills SPA
- feat(skills): footer copyright shows the tenant name as default & fallback to env copyright variable
- feat(web-containers): fixed base url of upload file proxy url showing default app dm url
- feat(skills): update skillsAI metatitle from localstorage platform name to display_meta_title
- feat(web-containers): display_meta_title & display_favicon renamed to title & favicon
- Adds a textarea for users training images
- Adds new settings to control the attachment, voice record, and voice call in the main spa

## [0.24.3]

- fix(mentor): fix google service api layer
- fix(mentor): add more naming options for nvidia and anthropic modals
- fix(mentor): better error messages for datasets creation

## [0.24.2]

- feat(web-container): proactive learner notification integration
- feat(mentor): added explicit image handling in markdown.
- feat(mentor): added error handling for images in markdown.
- feat(mentor): added error handling for user uploaded images in chat.

## [0.24.1]

- feat(web-containers): replace s3 url from auth customization images field with new file proxy url endpoint
- feat(mentor): clear files when sessionId changes
- feat(mentor): added flagged prompts feature

## [0.24.0]

- feat(mentor): mentor access v1 feature integrated. Only users access for now
- feat(mentor): added new in-chat file upload feature

## [0.23.11]

- chore(web-utils): mentor provider select default mentor from meta data

## [0.23.10]

- chore: stringify error on public settings for visibility

## [0.23.9]

- chore(web-utils): check for empty array string for tenant before triggering refresh

## [0.23.8]

- chore(web-utils): updates redirectToAuthSpa to accept argument for saving redirect

## [0.23.7]

- fix(web-utils): looping call to get public settings for mentor due to call to determine auth before applying cookie sync check

## [0.23.6]

- chore(web-utils): auth provider updates to ensure tenant switching clears syncing cookies

## [0.23.5]

- feat(web-containers): rbac management feature updated

## [0.23.4]

- More syncing updates between cookie and localstorage

## [0.23.3]

- Better cookie and localstorage comparism sync checks

## [0.23.2]

- force redirect users with start chat failures
- add verbose logging for insights on sentry on errors
- stop sending time tracking when user data is not available

## [0.23.1]

- feat(auth): implement cross-SPA logout synchronization via cookies
- Set logout timestamp cookie in both `redirectToAuthSpa` and `handleLogout` functions
- Automatically trigger logout across all SPAs when any app initiates logout
- Migrate SSO login to reusable component from web-containers package

## [0.23.0]

- fix(rbac): settings form issue with "Who Can Chat?" and "Who Can View?" using defaults
- dm token and edx jwt token expiry checks and force logouts
- cookie with localstorage syncing
- fix: shareable token was not working with new implementation for force login

## [0.22.8]

- fix(mentor): update apitoken resource string
- feat(web-containers): rbac management feature implemented

## [0.22.7]

- fix(mentor): fixed rbac permission check for api tab

## [0.22.6]

- fix(mentor): fixed rbac permission check for api tab

## [0.22.5]

- feat(web-containers): updated mentor provider not to run logic when user is accessing public route and no mentor id is provided
- fix(mentor): fixed middleware route regex for open routes

## [0.22.4]

- fix(web-containers): RichTextEditor should handle HTML input correctly

## [0.22.3]

- feat(web-containers): auth spa customization upload endpoint integrated
- feat(web-containers): notification added on sidebar footer menu and route navigation improved

## [0.22.2]

- feat(web-containers): auth spa customization implemented

## [0.22.1]

- feat(web-containers): non mentor recommendation_type converted to catalog on payloads
- feat(web-containers): platformOrg payload added to use recommended courses endpoint
- feat(web-containers): recommendation > typecheck issues fixed

## [0.22.0]

- feat(web-containers): Implement notification v1 feature as a common component
- feat(mentor): Integrated notification feature on mentor
- feat(mentor): RichTextEditor made a common component and existing usage replace
- feat(web-containers): RichTextEditor replaces existing wysiwygEditor
- feat(web-containers): Alert template feature implemented

## [0.21.9]

- fix(mentor): hide attachment button, voice chat and voice call buttons for anonymous users

## [0.21.8]

- feat(web-containers): recommended prompts feature integrated
- feat(skills): recommended feature search endpoint integration on progress

## [0.21.7]

- feat(mentor): add google slides and google docs tools to the chat tools.
- fix(mentor): add user email and time lapsed to memory card.
- feat(mentor): move mentor embed settings from the URL to the mentor settings endpoint.

## [0.21.6]

- fix(web-containers): analytics > topics > when rating empty display conversation graph
- fix(web-containers): profile > consistency labels issue fixed
- fix(web-containers): invite > community course flag deactivated from catalog list
- fix(web-containers): analytics > topics > playwright tests updated

## [0.21.5]

- feat(web-containers): course & program catalog invite implemented

## [0.21.4]

- feat(mentor): update get credentials endpoint to allow students to fetch credentials.

## [0.21.3]

- chore(mentor): use mentor db to load rbac permissions for a mentor

## [0.21.2]

- feat(mentor): add filters to memory tab. Filter by date range, category and username.

## [0.21.1]

- chore: adds NEXT_PUBLIC_ENABLE_RBAC to the entrypoint.sh

## [0.21.0]

- feat(rbac): add WithPermissions component for resource-based access control
- feat(rbac): implement rbacPermissionToDisplay utility for field-level permission checking
- feat(rbac): add checkRbacPermission function for resource path validation
- feat(rbac): integrate RBAC permissions with mentor settings and user type determination
- feat(rbac): add support for read, write, and delete permissions at field level
- feat(rbac): implement RBAC slice for centralized permission state management
- feat(rbac): add configurable RBAC enablement with config.enableRBAC() support
- feat(rbac): integrate permissions with useUserType hook for comprehensive access control
- fix(rbac): handle null/undefined permission objects gracefully with fallback defaults
- fix(rbac): support both boolean and string RBAC configuration values

## [0.20.15]

- fix(web-containers): analytics > financial page 500 issue on hover of cost per day graph

## [0.20.14]

- fix: hide project action buttons from students
- fix: update projects datasets table UI to match what is in the DatasetsTab
- feat: hide accessibility menu in embed mode
- feat: add google slides and google docs tools to the chat tools.
- fix(web-containers): analytics > topics > conversation y-axis shouldn't be decimal
- fix(web-containers): analytics > optimize axis charts
- fix(web-containers): analytics > transcript > unify conversation transcript titles
- fix(web-containers): analytics > transcript > loader added on search & label unification
- fix(web-containers): patched analytics > data reports download not to use window.open
- feat(web-containers): csv uplaod editor implemented
- feat(web-containers): csv uplaod editor integrated on invite user feature

## [0.20.13]

- fix(mentor): update the vector documents api call to use username instead of user id.
- style(mentor): update the voice call modal to make it more UI/UX friendly.

## [0.20.12]

- feat(web-containers): custom dns now has a verification feature for domains
- feat(mentor); updated rich text editor to be more fluid and have more options

## [0.20.11]

- fix: implementation for advertising tenant with user exhausted credits

## [0.20.10]

- style: updated chat textarea to be smaller in small screens
- style: reduce the clutter in the embed when suggested prompts are showing
- feat(mentor): extend toast message error to sentry capture Mentor [#801](https://github.com/iblai/ibl-web-frontend/issues/801)
- fix unrelated typecheck & lint issues

## [0.20.9]

- fix: unauthenticated user in advertising tenant not seeing advert

## [0.20.8]

- chore: change tenant advertisement implementation to use is_advertising from tenant public metadata
- fix: issue with mentor viewable by anyone and chat requiring auth in share chat functionality

## [0.20.7]

- [#595](https://github.com/iblai/ibl-web-frontend/issues/595) - Custom DNS implemented
- feat: added new accessibility menu
- fix: updated memories tab text
- fix: updated LaTeX preprocessor to only process string values

## [0.20.6]

- fix(auth): add tenant membership check before initiating join tenant flow
- feat(web-utils): enhance tenant provider to fetch and merge platform metadata from user apps
- fix(mentor): add missing `selectShowingSharedChat` selector to test mocks

## [0.20.5]

- updated "Explore" text in sidebar to "Mentors"
- updated LLM Modal UI
- changed table view of the datasets
- added document retrain feature
- [#660](https://github.com/iblai/ibl-web-frontend/issues/660) - Extend Profile Component by including Education, Experience, Resume tabs

## [0.20.4]

- [#756](https://github.com/iblai/ibl-web-frontend/issues/756) - Enable community mentors by default

## [0.20.3]

- fix(mentor): fix the accessibility issues in the embed button
- chore(mentor): show advanced features for students in main tenant
- fix(mentor): missing divider in user profile dropdown
- fix(mentor): removed the alert on auto join tenant

## [0.20.2]

- fix(mentor): public access points edge issues

## [0.20.1]

- fix(web-containers): Analytics data reports issue with playwright tests fixed

## [0.20.0]

- feat(mentor): Implemented comprehensive access control system for mentors with support for anonymous access, visiting users, and tenant-based authentication
- feat(mentor): Added advertising controls for login prompts and feature upsells
- updated latex pre processor to handle more latex options
- fix navigation from the create-mentor route to take user to the newly created mentor
- added user agreement toggle to the user agreement card under disclaimers tab
- fixed accessibility with with the embed mentor button

## [0.19.9]

- fix(web-containers): Analytics > Data Reports investigate data report issue

## [0.19.8]

- fix(web-containers): Analytics > Data Reports Troubleshoot race condition issue on report display

## [0.19.7]

- feat(web-containers): Analytics > Data Reports feature implemented

## [0.19.6]

- chore(mentor): update the title texts in the error pages
- chore(mentor): use "Community" for main tenant in the user profile dropdown

## [0.19.5]

- chore(ci): resolve linting, typechecking issues

## [0.19.4]

- feat(mentor): hide new projects behind a paid feature
- feat(mentor): new ui for the public view of the anonymous mentor and mentor viewable by anyone
- fix(mentor): fix the vector documents title overflowing
- fix(mentor): fix the overflow in the share page
- feat(mentor): added auth popover to the public view if mentor is main
- feat(mentor): remove the auth modal in the share screen when a user tries to log in

## [0.19.3]

- chore(mentor): supress sentry time tracking logs
- chore(mentor): restructure user profile and account mangement. no extra api calls made to acheive

## [0.19.2]

- [#644](https://github.com/iblai/ibl-web-frontend/issues/644) - Remove min_message payload from transcript endpoint

## [0.19.1]

- [#594](https://github.com/iblai/ibl-web-frontend/issues/594) - integrated Analytics component from web-containers
- Increased size of ecommerce pricing modal to 95vw

## [0.19.0]

- fix(mentor): Ensures sessions are created for every new mentor switch (also considers mentors in projects)

## [0.18.7]

- fix(mentor): UI alignment in the sidebar
- fix(mentor): ellipsis issue on sidebar
- fix(mentor): fix tenant logo not rendering in the share page

# [0.18.6]

- fix(mentor): start "new chat" feature is fixed to make sure chats are explicitly started
- fix(mentor): fix "new chat" button height
- fix(mentor): fix "new chat" button to margin to match the design
- fix(mentor): fix sidebar scroll when the user is on the analytics page
- fix(mentor): show proper tenant logo in the share page

## [0.18.5]

- fix(mentor): [#600](https://github.com/iblai/ibl-web-frontend/issues/600) - update voice call feature
- fix(mentor): [#584](https://github.com/iblai/ibl-web-frontend/issues/584) - update sidebar to match v0

## [0.18.4]

- [#596](https://github.com/iblai/ibl-web-frontend/pull/596) - Public Registration join link updated

## [0.18.3]

- fix(mentor): add proper error message when updating tools
- fix(mentor): fix the order of tenant key to the logo component, props first then params

## [0.18.2]

- [#570](https://github.com/iblai/ibl-web-frontend/issues/570) - Mentor | Datasets > Add temporary env variable allowing to disable some datasets resources from being added
- [#557](https://github.com/iblai/ibl-web-frontend/issues/557) - Mentor | Advanced mentor embed should display Suggested prompts or guided prompt or the welcome message as fallback
- [#541](https://github.com/iblai/ibl-web-frontend/issues/541) - Mentor | Advanced Mentor should display suggested prompts instead of static ones
- feat(mentor): recent messages and pinned messages should navigate to the correct view.
- fix(mentor): update `AI Disclaimer` to `Advisory`
- fix(mentor): show current mentor image in the share page
- fix(mentor): show current tenant image in the share page
- fix(mentor): update the projects UI to reflect what's on v0

## [0.18.1]

- Removed the auth modal that pops up when a user clicks login. Now the user clicks log in button and is redirected to the auth SPA.
- Made the public mentors `mentors viewable by anyone`, publicly accessible without requiring auth

## [0.18.0]

- [#536](https://github.com/iblai/ibl-web-frontend/issues/536) - Remove "Delete All" button from "all" category in memory tab
- [#401](https://github.com/iblai/ibl-web-frontend/issues/401) - Add new disclaimers tab and user agreement modal
- [#400](https://github.com/iblai/ibl-web-frontend/issues/407) - Add new projects feature
- [#530](https://github.com/iblai/ibl-web-frontend/issues/530) - Add iframe permission for screen sharing

## [0.17.0]

- feat(mentor): add new mentor memory feature [#421](https://github.com/iblai/ibl-web-frontend/issues/421) [#446](https://github.com/iblai/ibl-web-frontend/issues/446)
- feat(web-containers-mentor): [#496](https://github.com/iblai/ibl-web-frontend/issues/496) Add a public platform membership toggle + join link when enabled

## [0.16.2]

- [#499](https://github.com/iblai/ibl-web-frontend/issues/499) - NEXT_PUBLIC_STRIPE_ENABLED env var missing on the entrypoint.sh

## [0.16.1]

- [#488](https://github.com/iblai/ibl-web-frontend/issues/488) - Analytics > Make sure the Today’s filter bring out hours instead of repetitive same date label
- [#491](https://github.com/iblai/ibl-web-frontend/issues/491) - Bring back the embed icon subtitle feature

## [0.16.0]

- [#461](https://github.com/iblai/ibl-web-frontend/issues/461) - Add new UI view for a non-logged-in user.
- Accessibility(mentor): remove alt text from My Mentors icon for accessibility purposes

## [0.15.23]

- [#477](https://github.com/iblai/ibl-web-frontend/issues/477) Web Containers | Account > Advanced : Implement setting tenant SMTP Credentials

## [0.15.22]

- [#475](https://github.com/iblai/ibl-web-frontend/issues/475) - Show tenant key at first before Organization name fetch from endpoint & should be cached & invalidated upon mutation

## [0.15.21]

- [#414](https://github.com/iblai/ibl-web-frontend/issues/414) Refactored user profile dropdown
- [#466](https://github.com/iblai/ibl-web-frontend/issues/466) Web containers > Account component > Management > Updating roles not updating row dropdown fixed
- [#424](https://github.com/iblai/ibl-web-frontend/issues/424)
- [#434](https://github.com/iblai/ibl-web-frontend/issues/434)

## [0.15.20]

- fix(mentor): fix the accessibility issues in the add prompt modal [#453](https://github.com/iblai/ibl-web-frontend/issues/453)

## [0.15.19]

- fix(mentor): fix the accessibility issues in the add prompt modal [#453](https://github.com/iblai/ibl-web-frontend/issues/453)

## [0.15.18]

- [#406](https://github.com/iblai/ibl-web-frontend/issues/406) - Analytics new fixes updated

## [0.15.17]

- feat(mentor): implements time tracking

## [0.15.16]

- feat(mentor): at start of embed, only add embed to the dom when the user clicks on the bubble to prevent loading when user has not clicked triggering login on every load

## [0.15.15]

- refactor: update how sentry initializes
- fix: get shareable token using undefined as userId

## [0.15.14]

- chore: CODE REFACTORING with linting checks, type checks, branch naming checks, test checks, build checks, commit message checks
- fix(ci): isServer is declared but never used in next.config.ts
- chore(sentry): update sentry config

## [0.15.13]

- Fix video training not working for datasets.

## [0.15.12]

- [#404](https://github.com/iblai/ibl-web-frontend/issues/404) - Fix mentor accessability issues

## [0.15.11]

- [#404](https://github.com/iblai/ibl-web-frontend/issues/404) - Fix mentor accessability issues

## [0.15.10]

- [#402](https://github.com/iblai/ibl-web-frontend/issues/402) - Mentor Settings dropdown menu (not New chat) shouldn't appear on PRE_FREE_MODE
- fix(mentor): fix the my mentors modal to close modal when the currently selected mentor is clicked

## [0.15.9]

- fix(mentor): fix the accessibility issues in the history tab

## [0.15.8]

- add(mentor): useIframeMessageHandler to main Providers

## [0.15.7]

- accessibility(mentor): fix the accessibility for the explore page
- feat(mentor): made the base mentor configurable via env variables
- feat(mentor): add line clamp to the mentor description on explore section on the home page

## [0.15.6]

- [#395](https://github.com/iblai/ibl-web-frontend/issues/395) - Chat History > Fix overflow + markdown bug mobile display of selected chat conversation

## [0.15.5]

- add(mentor): add stg.explainer.kaplan.ai to the next.config.ts file

## [0.15.4]

- add(mentor): expect mentor sso login to accept redirect-path to overide existing one in localStorage
- fix(mentor): convert enableRBAC config value to return a boolean directly

## [0.15.3]

- [#355](https://github.com/iblai/ibl-web-frontend/issues/355) - Fix accessibility issues in the mentor app

## [0.15.2]

- [#378](https://github.com/iblai/ibl-web-frontend/issues/378) - Analytics > Transcript tab integrated

## [0.15.1]

- [#387](https://github.com/iblai/ibl-web-frontend/issues/387) - New Analytics UI issues fixed

## [0.15.0]

- feat(mentor): add disclaimer text to the chat input form from the mentor settings
- feat(mentor): display the disclaimer based on if the disclaimer text exists or not
- feat(mentor): add new toggles to the embed tab

## [0.14.6]

- [#384](https://github.com/iblai/ibl-web-frontend/issues/384) - Fix issue related to mentor dropdown not showing on Syracuse + Miscelleanous

## [0.14.5]

- [#378](https://github.com/iblai/ibl-web-frontend/issues/378) - Integrate endpoints to New Analytics UI

## [0.14.4]

- feat(mentor): added a logging system to the mentor app
- feat(mentor): added logs around the log in process.

## [0.14.3]

- updates(mentor): adds missing event listener for postmessage in providers

## [0.14.2]

- updates(mentor): adds listener for axd token to Providers

## [0.14.1]

- [#372](https://github.com/iblai/ibl-web-frontend/issues/372)
- Clicking on Modify (fork) on a Community mentor under a PRE_FREE_TRIAL should open PRICING MODAL
- When org name isn't yet updated, use Account as display name on Tenant Switcher
- Update Try it now to View all

## [0.14.0]

- adds(mentor): extra sentry configuration files to ensure sentry works
- fix(mentor): create a redirect api to initiate redirect to auth SPA

## [0.13.18]

- fix(mentor): fix the redirect to auth spa to use window.open instead of window.location.href
- fix(mentor): remove finally block from auth provider to prevent rendering of the children component when an error occurs

## [0.13.17]

- [#361](https://github.com/iblai/ibl-web-frontend/issues/361) - Fix Admin features on PRE_FREE_TRIAL mode working fine instead of opening Stripe Pricing UI

## [0.13.16]

- fix(mentor): fix the positioning of the mentor name in the iframe component.
- fix(mentor): remove the add datasets from using the useNavigate hook to using the useState hook.

## [0.13.15]

- [#349](https://github.com/iblai/ibl-web-frontend/issues/349) For community mentors, Edit mentors modal and tabs shouldn't be available until forkable feature ready
- [#357](https://github.com/iblai/ibl-web-frontend/issues/357) Implement Community Mentor fork feature

## [0.13.14]

- fix(mentor): fix the logo to be responsive
- [#350](https://github.com/iblai/ibl-web-frontend/issues/350) - Edit Mentor > History | Chat History breaking app when Anonymous chat is clicked upon because of non existing email

## [0.13.13]

- fix(mentor): fix the welcome chat to use the username as empty string if no username is provided

## [0.13.12]

- [#342](https://github.com/iblai/ibl-web-frontend/issues/342) - on mobile, remove the banner's button containing array icon and on click, trigger default button action
- [#344](https://github.com/iblai/ibl-web-frontend/issues/344) - Implement Community Mentors Feature and make explore page loads community mentors when enabled

## [0.13.11]

- [#340](https://github.com/iblai/ibl-web-frontend/issues/340) - Fix Header mentor dropdown menu on mobile leading by default to settings tabs instead of targeted tab

## [0.13.10]

- [#315](https://github.com/iblai/ibl-web-frontend/issues/315) - Show proactive prompt in home page
- [#297](https://github.com/iblai/ibl-web-frontend/issues/297) - Update the mentor SPA sidebar to match v0
- [#296](https://github.com/iblai/ibl-web-frontend/issues/296) - Update the mentor SPA navbar to match v0
- [#295](https://github.com/iblai/ibl-web-frontend/issues/295) - Fix dropbox datasets upload

## [0.13.9]

- [#336](https://github.com/iblai/ibl-web-frontend/issues/336) - Update Edit Mentor > History tab UI + endpoints integration

## [0.13.8]

- updates(mentor): removes unneccessary fetchUserMetadata api call

## [0.13.7]

- [#334](https://github.com/iblai/ibl-web-frontend/issues/334) - Extend Invite feature to incorporate bulk upload + Catalog Invite

## [0.13.6]

- feat(mentor): display system prompts in markdown format
- feat(mentor): add retry logic for websocket connection
- fix(mentor): fix the prompts tab to be responsive

## [0.13.5]

- [#315](https://github.com/iblai/ibl-web-frontend/issues/315) - Show proactive prompt in home page v3.
- [#314](https://github.com/iblai/ibl-web-frontend/issues/314) - Show guided prompts for anonymous embeds.

## [0.13.4]

- [#322](https://github.com/iblai/ibl-web-frontend/issues/322) - Wrapped contact email in system dark mode appears not too visible

## [0.13.3]

- updates(mentor): allows redirect to auth spa without logout in redirectToAuthSPA callback in AuthProvider
- [#306](https://github.com/iblai/ibl-web-frontend/issues/307) - Wrap chat error toast message with contact us mailto link

## [0.13.2]

- fix(mentor): fix the dataset file upload initialization point

## [0.13.1]

- fix(|web-containers): remove sentry from web containers
- fix(mentor): add sentry as a server action

## [0.13.0]

- feat(mentor): add delete mentor feature
- feat(mentor): add config to hide analytics
- feat(mentor): add config for dataset file upload limit
- feat(mentor): add new explore page for mentors when no mentor is selected
- feat(mentor): add better error handling pages for depending on the error code
- feat(web-containers): add shareable error pages and components with sentry error reporting

## [0.12.17]

- updates(mentor): clear localstorage on redirectToAuthSPA
- updates(mentor): dispatch storage event on receiving new localstorage data via postmessage

## [0.12.16]

- [#284](https://github.com/iblai/ibl-web-frontend/issues/284) - Updating Advanced tab component

## [0.12.15]

- feat(mentor): add the mentor training maximum file size to be configurable via env variables
- fix(mentor): make sure the dropbox files sent to the backend are arrays

## [0.12.14]

- fix(mentor): hide the prompt button in chat if no prompts are available

## [0.12.13]

- [#284](https://github.com/iblai/ibl-web-frontend/issues/284) - Have an Advanced tab on the Account component handling metadatas for each SPA

## [0.12.12]

- fix(mentor): fix the prompt gallery add prompt button to only be visible to non students

## [0.12.11]

- fix(mentor): fix the starter templates, explore mentors and tools section to be visible to logged in users only
- fix(mentor): center the mentor name in the welcome chat new component

## [0.12.10]

- fix(mentor): fix the prompts tab to use the prompt search endpoint
- fix(mentor): add "All" category to the prompt gallery modal
- fix(mentor): starter templates automatically start the chat when clicked
- fix(mentor): guided prompts auto start chat in default embed mode
- fix(mentor): fix the add prompts button to match the new design

## [0.12.9]

- fix(mentor): fix the app banner to be configurable via env variables
- accessibility(mentor): fix the invite user dialog title and description

## [0.12.8]

- fix(mentor): fix the chat input form buttons to display relative to the window width
- accessibility(mentor): fix the send invite button html semantics.
- fix(mentor): hide the prompts button in embed mode.
- fix(mentor): hide disabled buttons in the inside buttons.

## [0.12.7]

- accessibility(mentor): fix the LLM provider modal button accessibility/semantic html

## [0.12.6]

- accessibility(mentor): fix the notitifications dropdown button aria-label
- accessibility(mentor): fix the explore mentors and tools section button height

## [0.12.5]

- [#275](https://github.com/iblai/ibl-web-frontend/issues/275) - Handle show Ecommerce banner whenever a 402 is received from any endpoint on all SPAs
- [#275](https://github.com/iblai/ibl-web-frontend/issues/275) - Making the chat toast error message on credit count exhausted persistent

## [0.12.4]

- fix(mentor): added back the same default mentor UI for the embed.

## [0.12.3]

- fix(mentor): mentor banner only appears for main tenant and make banner configurable
- fix(mentor): fixed chat textbox inner buttons to display relative to the window width
- fix(mentor): stop rendering of the use responsive hook to optimize app performance

## [0.12.2]

- [#271](https://github.com/iblai/ibl-web-frontend/issues/271) - Integrate new invite user UI

## [0.12.1]

- [#267](https://github.com/iblai/ibl-web-frontend/issues/267) - Have new notifications UI as common component

## [0.12.0]

- feat(mentor): added new mentor home page

## [0.11.7]

- [#254](https://github.com/iblai/ibl-web-frontend/issues/254) - Optimize Profile dropdown component fixing profile image on upload not showing up on the profile dropdown trigger

## [0.11.6]

- fix(mentor): add auth data while signalling loaded
- update(mentor): remove the use of useSearchParams from next/navigation in the useAdvancedChat
- [#246](https://github.com/iblai/ibl-web-frontend/issues/246) - Now using the Integration & credentials endpoints for Schema & LLMs

## [0.11.5]

- [#246](https://github.com/iblai/ibl-web-frontend/issues/246) - External Provider Keys integration on Account component

## [0.11.4]

- update(mentor): redirect to no mentors page only if mentor is not in embed mode
- update(mentor): reload the UI when mentor receive auth data while in embed mode

## [0.11.3]

- update(data-layer): Ensure that a token is defined before sending the authorization header

## [0.11.2]

- [#254](https://github.com/iblai/ibl-web-frontend/issues/254) - User Profile dropdown now a common component, in use, replacing old Profile dropdown component

## [0.11.1]

- updates(mentor): saveUserObjectToLocalStorage save stringified JSON data
- updates(mentor): tenant provider only determines user route when user is not accessing a public route

## [0.11.0]

- fix(mentor): redirect loop caused by 401s on logout getting user's metadata
- update(mentor): send loaded signal before ready signal
- update(web-container): add defaulthandler to useIframeHandler" -m "add default handler for auth data sent over postmessage

## [0.10.10]

- updates(mentor): initiate logout on 401 while redirecting to auth SPA

## [0.10.9]

- [246](https://github.com/iblai/ibl-web-frontend/issues/246) - Integration > External Provider feature 95% done but disabled until backend gives out appropriate provider fields list endpoint
- [#247](https://github.com/iblai/ibl-web-frontend/issues/247) - Account component > Organization > Dark logo container background set to dark
- [#247](https://github.com/iblai/ibl-web-frontend/issues/247) - Account component > Integration > Responsiveness optimized
- [#247](https://github.com/iblai/ibl-web-frontend/issues/247) - Profile component > Socials > Wrongful error message displayed on all socials input field on blur of one field

## [0.10.8]

- accessibility(mentor): add focus trap to the embed iframe
- accessibility(mentor): add proper ARIA to the embed navbar dropdown menu
- accessibility(mentor): fix the color of the chat input placeholder

## [0.10.7]

- [#225](https://github.com/iblai/ibl-web-frontend/issues/225) - Update Web Container Profile & Account UI + Add Organization Tab + API Key UI

## [0.10.6]

- update(mentor): remove extra padding bottom in mobile screens chat input form

## [0.10.5]

- add(mentor): create AutoResizeTextarea for growing textarea on mobile

## [0.10.4]

- fix(mentor): stop using flowbite tooltip for shadcn-ui tooltip component
- fix(mentor): fix the grammar and capitalization of the tooltip content

## [0.10.3]

- fix(web-utils): add error to to error handler interface in use-advanced-chat hook to make for more robust error handling
- fix(mentor): fix text overflow in the chat messages
- fix(mentor): add sentry reporting to the use advanced chat hook

## [0.10.2]

- fix(mentor): fix mentor image upload.
- fix(mentor): increase modal width and adjust form layout in CreateMentorModal
- fix(mentor): integrate screen sharing toggler in have real-time effect on the screen share button
- feat(web-utils): add screen sharing capability to advanced chat hook and update WEB_SEARCH tool name and add SCREEN_SHARE constant
- fix(mentor): enhance create mentor modal button feedback andupdate toast notifications and error handling in useCreateMentor hook

## [0.10.1]

- fix(mentor): fix error handling when initializing the screen sharing/call service
- fix(mentor): error handling when adding training document.

## [0.10.0]

- feat(mentor): integrate screen sharing with livekit

## [0.9.16]

- [#227](https://github.com/iblai/ibl-web-frontend/issues/227) - Embedded mentor bubble logo doesn't match default fallback icon when no image selected

## [0.9.15]

- fix(mentor): fix recent messages filter for logged in users
- fix(mentor): make help and support buttons work in embed mode

## [0.9.14]

- [#218](https://github.com/iblai/ibl-web-frontend/issues/218) - Ecommerce bug on new user showing banner despite credits count available

## [0.9.13]

- [#216](https://github.com/iblai/ibl-web-frontend/issues/216) - Add necessary CSS classnames to layout for embed customizations

## [0.9.12]

- [#210](https://github.com/iblai/ibl-web-frontend/issues/210) - Embed Custom Floating Icon should support more options : padding, image size, shadow flag, stroke etc added

- [#211](https://github.com/iblai/ibl-web-frontend/issues/211) - Profile picture upload feature implemented

- [#212](https://github.com/iblai/ibl-web-frontend/issues/212) - Gravatar fallback usage on profile pic now a flag under env variables

- [#213](https://github.com/iblai/ibl-web-frontend/issues/213) - Add Embed Default External CSS URL Env variable feature

## [0.9.11]

- fix(mentor): fixed iframe open by default not working

## [0.9.10]

- accessibility(mentor): add iframe accessibility when user clicks iframe chat bubble
- accessibility(mentor): mentor tab accessibility on small screens

## [0.9.9]

- [#201](https://github.com/iblai/ibl-web-frontend/issues/201) - Toast error message optimized to show backend error as priority
- feat(mentor): integrate react-syntax-highlighter for enhanced code formatting in markdown
- feat(mentor): add CopyButtonIcon component for clipboard functionality
- feat(mentor): add iframe check before setting external CSS in Providers component
- accessibility(mentor): made iframe accessibility when user clicks iframe chat bubble

## [0.9.8]

- [#201](https://github.com/iblai/ibl-web-frontend/issues/201) - Website Crawl Dataset Resource implemented + Accessibility features

## [0.9.7]

- add(mentor): show a permanent toast for a shareable link to inform the user that the token is disabled

## [0.9.6]

- [#194](https://github.com/iblai/ibl-web-frontend/issues/194) updated : Overall UI made consistent + optimization

## [0.9.5]

- fix(mentor): update iframe bubble image url

## [0.9.4]

- updates(mentor): Dockerfile to pnpm install from package.json

## [0.9.3]

- [#194](https://github.com/iblai/ibl-web-frontend/issues/194) - Embed Custom Floating Bubble integration added

## [0.9.2]

- fix(mentor): remove create mentor modal from the modal container
- fix(mentor): add sentry error handling to all catch blocks

## [0.9.1]

- fix(mentor): iframe chat bubble image
- fix(mentor): chat input form button alignment
- fix(web-utils): update tenant key handling in TenantProvider to use context
- accessibility(mentor): made the chat bubble button accessible

## [0.9.0]

- invalidate the shearable link api caches by just mutating on update instead of invalidating completely (which may lead to extra api calls)
- add sentry configurations

## [0.8.13]

- feat(web-utils): enhance loading state management in auth, mentor, and tenant providers
- refactor(web-utils): update tenant key handling in MentorProvider and TenantProvider to use context
- fix(mentor): adjust text alignment in LLM provider modal for improved readability

## [0.8.12]

- feat(web-utils): add custom hook for fetching mentor settings and integrate it into advanced chat
- fix(mentor): fix welcome message handling and WebSocket connection logic
- ui(web-containers): update SelectTrigger class for improved SVG visibility
- refactor(mentor): simplify user profile dropdown by consolidating help options into a single item

## [0.8.11]

- [#186](https://github.com/iblai/ibl-web-frontend/issues/186) - Mobile chat on safari browser weirdly zooms SPA + Mentor Settings modal to be made bigger
- [#188](https://github.com/iblai/ibl-web-frontend/issues/188) - Weird display bug issue on vertical very tight scroll

## [0.8.10]

- [#186](https://github.com/iblai/ibl-web-frontend/issues/186) - Mobile chat on safari browser weirdly zooms SPA + Mentor Settings modal to be made bigger

## [0.8.9]

- [#184](https://github.com/iblai/ibl-web-frontend/issues/184) - Ecommerce feature : Banner appears on users with old product skus & expiry date display issue fixed

- [#181](https://github.com/iblai/ibl-web-frontend/issues/181) - Newest Vercel UI Mentor Settings tabs header layout from horizontal display to vertical display update integration

## [0.8.8]

- [#179](https://github.com/iblai/ibl-web-frontend/issues/179) - Update Tenant Switching Component Props
- fix(mentor): add mentorId to useGetLllmsQuery as query param filer
- fix(mentor): adjust the rich text editor to not overflow the container

## [0.8.7]

- feat(mentor): add KaTeX support for rendering mathematical expressions in markdown
- feat(mentor): enhance help center navigation with keyboard accessibility
- feat(mentor): add Help Center URL to environment variables and user profile navigation to help users get help
- fix(mentor): standardize logout text casing in user profile navigation
- fix(mentor): adjust spacing in user profile navigation and update logout text for consistency
- fix(web-containers): adjust padding in tenant selection trigger for improved layout

## [0.8.6]

- accessibility(mentor): update the user profile dropdown to allow keyboard navigation
- accessibility(mentor): added auto complete to input fields

## [0.8.5]

- fix (mentor) : Ecommerce flow updated as no longer modal being displayed on executeWithTrialCheck function
- feat(mentor): integrate user role checks and free trial dialog in prompt card component
- feat(mentor): add 'metadata' field to nav bar and edit mentor modal
- fix(mentor): update aria-label and placeholder in EditPromptModal for clarity
- fix(mentor): re-enable disabled state for CopyButton in prompts tab && disable guided prompt when write is false
- refactor(mentor): rename 'mentor' field to 'mentor_name' in settings form and related components
- feat(mentor): update prompts and safety tabs to display 'Active' or 'Inactive' status based on settings
- fix(mentor): enable button functionality in settings tab and remove unnecessary class from input

## [0.8.4]

- fix(mentor): replace WithPermissionsView with WithFormPermissions

## [0.8.3]

- fix(mentor): remove validated values from the settings tab

## [0.8.2]

- feat(mentor): integrate WithPermissionsView for moderation and safety system toggles in SafetyTab
- feat(mentor): enhance settings tab to include additional mentor details in form submission
- feat(mentor): add WithPermissionsView component to manage field permissions in PromptsTab
- refactor(mentor | web-utils): rename setMessages to setMessage and update to handle single message instead of array
- fix(mentor): ensure username is checked before refetching recent messages
- refactor(web-utils): update chat hook export to use new version

## [0.8.1]

- Admins under main are excluded from Ecommerce Restrictions even when not having credits

## [0.8.0]

- implement shareable link in embed tab

## [0.7.3]

- fix(mentor): make the selected recent message highlighted.
- fix(mentor): refetch the recent messages after the first AI message is streamed.
- fix(mentor): update form data to properly update the mentor name.

## [0.7.2]

- [#160](https://github.com/iblai/ibl-web-frontend/issues/160) fix (mentor) : - Ecommerce Feature + Mentor SPA : Ecommerce new flow update + restrictions

## [0.7.1]

- feat(mentor): mentor public settings endpoint is now only used by non logged in users.
- feat(mentor): logged in users use the mentor settings endpoint.

## [0.7.0]

- feat(mentor): removed the get mentor details endpoint from

## [0.6.10]

- fix(mentor): make recent messages filter by the current mentor

## [0.6.9]

- fix(mentor): settings modal mentor list. Fixing the type errors, isLoading, isFetching not properly exported making the app to crash

## [0.6.8]

- feat(analytics): implemented comprehensive analytics system with mentor selection state management, replacing direct API calls with centralized state handling across analytics pages
- feat(mentor): enhanced mentor selection functionality for both analytics view and standard navigation workflows
- feat(mentor): integrated analytics actions with improved modal navigation and user interface updates
- fix(mentor): improved mentor name display in navigation bar by removing unnecessary text elements
- fix(mentor): enhanced API key management with proper handling of null values for creation and expiration dates
- chore(mentor): removed debug logging from useMentorsWithPagination hook for cleaner production code

## [0.6.7]

- fix(mentor): withPermissions delete functionality in api-tab

## [0.6.6]

- fix(mentor): withPermissions delete functionality

## [0.6.5]

- feat(mentor): implemented comprehensive RichTextEditor with toolbar and formatting options to replace basic Textarea components across modals (AddPromptModal, EditMentorModalDialog, EditPromptModal)
- feat(mentor): added Tiptap extensions and markdown-to-HTML conversion utilities for enhanced text editing
- fix(web-utils): improved WebSocket connection handling for better stability

## [0.6.4]

- updates(mentor): add permission wrappers for the api tab

## [0.6.3]

- fix(mentor): update Google Drive picker configuration to disable multiselect and improve accessibility by enabling pointer events on picker elements
- updates(data-layer): adds types to mentorReducer
- feat(mentor): introduce REDIRECT_PATH_LOCAL_STORAGE_KEY constant and update tenant switching logic to use it
- feat(mentor): add link functionality to document titles in DocumentSidebar for improved navigation
- refactor(mentor): simplify export chat history logic and improve loading state handling in HistoryTab
- refactor(mentor): utilize parsePrompt utility for rendering prompts in PromptsTab, SafetyTab, and PromptCard components
- feat(mentor): integrate rehype and remark for HTML to Markdown conversion in utils.ts
- refactor(mentor): update success toast messages to indicate documents are queued for training

## [0.6.2]

- fix(mentor): disable delete in datasetitem component if no delete permission is set

## [0.6.1]

- updates(mentor): enable field level permission access in rbacPermissionToDisplay

## [0.6.0]

- permissions update to make use of object level permission and field level permissions seperately
- updates(mentor): adds delete object level permission and expose canDelete to child of WithFormPermissions

## [0.5.1]

- refactor(mentor): improve layout and styling in PromptGalleryModal for better responsiveness
- fix(mentor): Update the tooltips to have capitalize texts
- fix(mentor): use the correct key for the payload for addTrainingDocument
- fix(mentor): correct xai image extension
- refactor(mentor): attempt to get all logos from backend even the main tenant logo
- fix(mentor): update S3 hostname configuration to allow wildcard subdomains
- feat(mentor): add new hostname configuration for AI manager
- refactor(chat-hook): optimize web browsing check with useMemo and add effect for tool dispatch
- feat(mentor): refactor web search button into a separate component for improved readability and maintainability
- fix(chat-hook): dispatch tools in useAdvancedChat after response
- fix(chat-hook): add TypeScript ignore comment for userId in editSession call
- fix(chat-hook): add type annotation for tool slug in mentor tools mapping
- fix(mentor): update can_use_tools logic to reflect tool availability based on selected tools
- fix(tenant-provider): update tenant determination logic to handle local storage and public route access
- feat(chat-input): integrate active tools management and update session tools functionality
- feat(constants): add TOOLS constant for web search tool
- feat(profile): add validation schema for social media usernames in profile form
- feat(advanced-chat): implement updateSessionTools function to manage active tools in chat sessions
- feat(session-api): add editSession mutation to update session data
- feat(chat-slice): add tools state and actions for managing chat tools
- fix(tools-tab): update tool handling to ensure proper slug mapping and include can_use_tools in formData
- refactor(mentor): enhance Google Drive picker integration with Next.js Script component and proper state management
- feat(mentor): add comprehensive error handling and force close functionality to Google Drive picker to prevent stuck modals
- feat(mentor): implement complete reset mechanism for Google Drive picker to ensure fresh start on each use
- fix(mentor): remove 'All' option from PromptGalleryModal and set first category as default selection
- fix(mentor): add type annotations for category in PromptGalleryModal to improve type safety
- chore(web-containers): update tsconfig.json to adjust rootDir and enhance path mappings for data-layer integration

## [0.5.0]

- updates(mentor): accept email param on the root route and use that to initiate login via otp into that email

## [0.1.0]

- Update @iblai/data-layer to 0.0.5
- Update @iblai/web-containers to 0.0.6
- Update tailwind configuration to pick up classnames from @iblai/web-containers

## [0.0.3]

- fix dynamic env load on runtime. Add .env.js reference to script
- hides the recent messages and pinned messages in mobile or when the sidenav is closed

## [0.0.2]

- adds the vector documents listing on the right side
- adds the recent messages and pinned messages on the left side
- update config to override build time environments with runtime environments

## [0.0.1]

- Initial Release
