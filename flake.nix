{
  description = "Comidainas: el entorno de desarrollo (las dependencias de JS las fija pnpm-lock.yaml)";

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
        # NoCC: nothing here compiles native code, and mkShell's DEVELOPER_DIR
        # breaks Apple's xcrun shims.
        devShells.default = pkgs.mkShellNoCC {
          packages = with pkgs; [
            nodejs_22
            pnpm
            # The project's own rules under lint/ast-grep run with this one.
            ast-grep
          ];
        };
      }
    );
}
