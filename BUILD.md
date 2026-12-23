# Compilar
No Windows x64 com PowerShell 7, Node e npm, abra a raiz do código. Mantenha tests/base.obj, app/depth.onnx, app/infer.js, app/index.html e app/style.css.

1. Execute npm.cmd ci --ignore-scripts --no-audit.
2. Execute ./build.ps1. O script extrai o SDK Microsoft.Web.WebView2 1.0.3351.48 de NuGet quando w não existe. Usa esbuild e o csc do .NET Framework x64 em Windows. Não compile com o executável aberto.
3. Rode .\FORGE3D.exe --test numa cópia de desenvolvimento. Esse modo substitui arquivos de exemplo e capturas de mesmo nome em examples e tests. Confira a data de results.txt ou error.txt. O uso normal não ativa a ponte de testes.

O binário de profundidade vem da [conversão ONNX](https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx). SHA-256 FCF51F1B230362B28690BB9D1809BF0431F29CAD20534E3F589BD7285547F20D. A prova inicial tests/proof.js é histórica e foi executada como src/main.js no checkpoint 0816037.

## Versão 0.2
O build monta app/pose-worker.js e app/wasm a partir de @mediapipe/tasks-vision. Antes da suíte, abra Criar e use o botão para obter o modelo, ou coloque app/pose.task com o hash publicado em MODEL_LICENSES.md. Execute em uma pasta gravável. Feche o programa antes de recompilar. O hash do modelo e o domínio são fixos no host. O teste usa referência sintética própria.
