# Existing build environment

Checked: 2026-10-29, read-only. No application implementation/tests, installations, system repairs, shell-profile edits, or Tailscale configuration changes were performed.

## Recommended tools already installed

Use the installed versioned Rust toolchain and nvm Node binary directly. There is no need to repair Homebrew or download another runtime to begin development after the test seams are confirmed.

| Tool | Observed working installation | Notes |
| --- | --- | --- |
| Rust/Cargo | `rustup run 1.90.0 rustc --version` and `cargo --version` report 1.90.0. | Native `aarch64-apple-darwin`, Wasm `wasm32-unknown-unknown`, and Clippy are installed. Rustfmt is absent in this toolchain. |
| Rust/Cargo alternative | `rustup run 1.88.0 rustc --version` and `cargo --version` report 1.88.0. | Native/Wasm targets, Clippy, and rustfmt 1.8.0 are installed. Can provide formatting without installing a new component; confirm compatibility with the selected code and dependency MSRVs. |
| Node | `/Users/melikhov/.nvm/versions/node/v24.21.0/bin/node` reports `v24.21.0`, `darwin arm64`. | Preferred existing frontend build runtime. |
| npm | npm reports 11.8.0 when the preceding Node `bin` directory is first on the command's PATH. | Prefix PATH for the whole npm command, because npm's launcher resolves `node` through PATH. |
| Other Node installations | nvm `v22.23.3` and `v23.5.0` both return their versions successfully. | Prefer the available Node 24 LTS line; the official release table lists Node 23 and 25 as EOL. |

These are local executable/version observations, not application build or test results. Node's release policy recommends Active or Maintenance LTS for production applications, and the inspected release table lists Node 24 as LTS. [Official Node release policy/table](https://nodejs.org/en/about/previous-releases)

The default rustup `stable-aarch64-apple-darwin` installation is still Rust/Cargo 1.68.2. Selecting a versioned toolchain avoids changing that global default. Rustup officially supports command-level `+<toolchain>` selection, `RUSTUP_TOOLCHAIN`, and a checked-in `rust-toolchain.toml`; it also documents that `rustup override` stores state in rustup's home configuration. Prefer an explicit command or repository toolchain file here. [Rustup overrides](https://rust-lang.github.io/rustup/overrides.html)

Examples for later authorized work, not commands executed by this exploration:

```sh
cargo +1.90.0 check
cargo +1.90.0 test
cargo +1.90.0 clippy
cargo +1.88.0 fmt --check

env PATH="/Users/melikhov/.nvm/versions/node/v24.21.0/bin:$PATH" npm --version
```

When implementation begins, a minimal repository `rust-toolchain.toml` can pin `channel = "1.90.0"`; omit an uninstalled `rustfmt` component unless installing it is separately authorized. A `.nvmrc` containing `24.21.0` records the Node version for `nvm use`, but does not on its own reorder PATH in every shell. A project launcher can set the command's Node PATH explicitly. [Rustup toolchain-file settings](https://rust-lang.github.io/rustup/overrides.html#the-toolchain-file), [nvm .nvmrc documentation](https://github.com/nvm-sh/nvm#nvmrc)

## Homebrew Node mismatch

`/opt/homebrew/bin/node` selects Homebrew Node 25.6.0. `otool -L` confirms that binary links to `/opt/homebrew/opt/llhttp/lib/libllhttp.9.3.dylib`, which is absent. The installed llhttp library is 9.4.3 with 9.4 and unversioned symlinks. Homebrew's `node@20` and `node@22` aliases both point at the same 25.6.0 Cellar directory, so they are not independent working alternatives on this Mac.

Do not create a compatibility symlink or relink/reinstall Homebrew as part of this project: the existing nvm runtime avoids the broken binary without changing shared software. No ABI-compatibility assumption between llhttp versions was made.

## Bundled runtimes inspected

Read-only application-package file enumeration found standalone runtime candidates in normal `/Applications` bundles:

- ChatGPT: `/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node`, working `v24.21.0`, arm64.
- RStudio: bundled x86/arm64 Node and Quarto Deno binaries.
- Adobe bundles: additional Node binaries.

The nvm runtime is preferable to depending on another application's internal package layout. No private application support/data directories were inspected, and the RStudio/Adobe binaries were not executed. No standalone Bun/Deno was found on PATH or in the usual Homebrew/user-install locations checked; this is not an exhaustive whole-disk claim.

## Tailscale observation

`/usr/local/bin/tailscale` is a small wrapper around `/Applications/Tailscale.app/Contents/MacOS/Tailscale`. Even `tailscale version` reports `Failed to load preferences` in this sandbox, consistent with the earlier status failure. This does not establish whether the host app is disconnected or broken. No preference files were inspected, and no Serve, connection, certificate, or network settings were changed. Tailscale availability is not a prerequisite for local application implementation or offline operation.

## Download fallback

No download is currently necessary. If a self-contained workspace-local runtime later becomes required, use an official Node Darwin-arm64 archive plus its published checksum, extracted under `.tools/` or `/private/tmp`, and pin the exact version. Verify the release's actual official download/checksum URLs at that time; no archive URL was selected or downloaded here. Keep dependencies/build caches local to authorized project/temp locations where required. This avoids modifying shared tool installations.
