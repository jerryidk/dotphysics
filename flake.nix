{
  description = "Dotphysics: learn physics by playing with it";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin" ];
      each = f: nixpkgs.lib.genAttrs systems (s: f nixpkgs.legacyPackages.${s});
      # KaTeX typesets the maths. Only the files the browser needs.
      katex = pkgs: pkgs.runCommand "katex-0.16.22" {
        src = pkgs.fetchzip {
          url = "https://registry.npmjs.org/katex/-/katex-0.16.22.tgz";
          hash = "sha256-t5BEHUZ/frvwPZ8Np6kSExPsH/yp1mgy49uKEU0XWIc=";
        };
      } "mkdir -p $out/fonts && cp $src/dist/katex.min.css $out/ && cp $src/LICENSE $out/LICENSE.txt && cp $src/dist/katex.mjs $out/katex.js && cp $src/dist/fonts/*.woff2 $out/fonts/";
      # Points vendor/katex in a working copy at the pinned version.
      link = pkgs: "mkdir -p vendor && ln -sfn ${katex pkgs} vendor/katex";
    in
    {
      # The static site, tested, ready to put on any web host.
      packages = each (pkgs: {
        default = pkgs.stdenvNoCC.mkDerivation {
          pname = "dotphysics";
          version = "0.1.0";
          src = self;
          nativeBuildInputs = [ pkgs.nodejs ];
          postPatch = "mkdir -p vendor && cp -r ${katex pkgs} vendor/katex";
          doCheck = true;
          checkPhase = "node --test test/*.test.js";
          installPhase = "mkdir -p $out && cp -r index.html css js subjects vendor $out/ && rm -f $out/subjects/*/outline.md $out/subjects/*/challenges/attacks.js";
        };
      });

      # `nix run` serves the working copy when started in the repo, else the built site.
      apps = each (pkgs:
        let
          serve = pkgs.writeShellApplication {
            name = "dotphysics-serve";
            runtimeInputs = [ pkgs.static-web-server ];
            text = ''
              root=${self.packages.${pkgs.stdenv.hostPlatform.system}.default}
              if [ -f index.html ] && [ -d subjects ]; then root=.; ${link pkgs}; fi
              port="''${1:-5173}"
              echo "Dotphysics is at http://localhost:$port"
              exec static-web-server --host 127.0.0.1 --port "$port" --root "$root" --cache-control-headers false
            '';
          };
        in
        { default = { type = "app"; program = "${serve}/bin/dotphysics-serve"; }; });

      devShells = each (pkgs: {
        default = pkgs.mkShell { packages = [ pkgs.nodejs pkgs.static-web-server ];
          shellHook = ''if [ -f index.html ] && [ -d subjects ]; then ${link pkgs}; fi'';
        };
      });

      checks = each (pkgs: { default = self.packages.${pkgs.stdenv.hostPlatform.system}.default; });
    };
}
