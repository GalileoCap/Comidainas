{
  description = "Comidainas: el entorno de desarrollo (las dependencias las fijan pnpm-lock.yaml y server/Cargo.lock)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-utils.url = "github:numtide/flake-utils";
    # A Rust toolchain with the standard library of Linux targets, for the server's binary.
    fenix = {
      url = "git+https://github.com/nix-community/fenix?shallow=1";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    {
      nixpkgs,
      flake-utils,
      fenix,
      ...
    }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
        toolchain = fenix.packages.${system};
        mkShell = if pkgs.stdenv.hostPlatform.isDarwin then pkgs.mkShellNoCC else pkgs.mkShell;
      in
      {
        # On macOS, mkShell's DEVELOPER_DIR breaks Apple's xcrun shims, so the
        # server links and builds SQLite with the system's cc. On Linux (CI),
        # mkShell brings the cc.
        devShells.default = mkShell {
          packages = with pkgs; [
            nodejs_22
            pnpm
            # The project's own rules under lint/ast-grep run with this one.
            ast-grep
            # The sync server under server/ (A45).
            cargo
            rustc
            clippy
            rustfmt
          ];
        };
        # scripts/deploy-server builds the server here: a static binary for
        # Linux on x86_64 or aarch64, linked by zig, from any machine.
        devShells.deploy = mkShell {
          packages = [
            (toolchain.combine [
              toolchain.stable.cargo
              toolchain.stable.rustc
              toolchain.targets.x86_64-unknown-linux-musl.stable.rust-std
              toolchain.targets.aarch64-unknown-linux-musl.stable.rust-std
            ])
            pkgs.cargo-zigbuild
            pkgs.zig
          ];
        };
      }
    );
}
