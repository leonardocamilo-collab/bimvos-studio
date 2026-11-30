# BIBLIOTECAS DE TERCEIROS

`vendor/openskp.mjs` é um pacote (feito com esbuild) do leitor de SketchUp do OpenSKP, versão 1.7.0, commit b5e2824 de 30/11/2026. Ele reúne três bibliotecas:

| Biblioteca | Para quê | Licença | Fonte |
|---|---|---|---|
| OpenSKP (TypeScript) | Lê arquivos .skp (SketchUp 4 a 2026, sem SDK) | MIT · © 2024-2026 Ahsan Mehmood | github.com/iamahsanmehmood/openskp |
| fflate | Descompacta o contêiner das versões 2021+ | MIT · © Arjun Barrett | github.com/101arrowz/fflate |
| earcut | Triangula as faces | ISC · © Mapbox | github.com/mapbox/earcut |

O texto completo das três licenças está no começo de `openskp.mjs`. O OpenSKP não é afiliado à Trimble nem ao SketchUp.

Os arquivos de teste em `test/fixtures/*.skp` vêm do repositório do OpenSKP (MIT).
