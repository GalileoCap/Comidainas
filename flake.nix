{
  description = "Comidainas: el entorno de desarrollo (las dependencias las fijan pnpm-lock.yaml y server/Cargo.lock)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs =
    { nixpkgs, flake-utils, ... }:
    flake-utils.lib.eachDefaultSystem (
      system:
      let
        pkgs = import nixpkgs { inherit system; };
      in
      {
        # On macOS, mkShell's DEVELOPER_DIR breaks Apple's xcrun shims, so the
        # server links and builds SQLite with the system's cc. On Linux (CI),
        # mkShell brings the cc.
        devShells.default = (if pkgs.stdenv.hostPlatform.isDarwin then pkgs.mkShellNoCC else pkgs.mkShell) {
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
      }
    );
}
