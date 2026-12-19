/** The packages a production build keeps as files rather than bundling in. */
const BUNDLED_AS_FILES =
  /firebase-admin|@google-cloud\/|google-auth-library|google-gax|gaxios|gcp-metadata|gtoken|@grpc\/|protobufjs|proto3-json-serializer|@sentry\//

export default defineNitroConfig({
  compatibilityDate: '2026-09-14',
  experimental: { asyncContext: true },
  srcDir: 'server',
  ignore: ['**/*.test.ts'],
  // Cloud Run runs the bundle in an oven/bun container (Dockerfile): Bun.serve
  // answers the requests. The service's limits live in infra/function.tf alone.
  preset: 'bun',
  // Rollup minifies the whole backend into one file. The maps are uploaded to
  // Sentry at deploy time and stay out of the deployed bundle.
  sourceMap: true,
  // Every file left in node_modules is paid for on each cold start, so the
  // dependencies are bundled in. The Firebase and gRPC stack stays on disk:
  // google-gax reads its .proto files through `__dirname`, which has no meaning
  // inside an ES module, and firebase-admin requires @google-cloud/firestore by
  // deep path. Sentry stays whole, or a second copy of @sentry/core would load
  // beside the bundled one.
  externals: {
    external: [BUNDLED_AS_FILES],
    inline: [(id) => !BUNDLED_AS_FILES.test(id)],
  },
  // jws does `require('stream')` and expects the Stream constructor, not the
  // module namespace rollup hands a bare require of a builtin.
  commonJS: { requireReturnsDefault: 'preferred' },
  rollupConfig: {
    treeshake: {
      moduleSideEffects: (id) => id.includes('/graphql/') || id.includes('node_modules'),
    },
  },
  runtimeConfig: {
    // The service accounts whose Google ID tokens open /admin/*, and the audience
    // they are minted for (the function's own URL), both set by Terraform.
    adminCallers: '',
    selfUrl: '',
    sentryDsn: '',
    // Baked in at build time by the deploy workflow (the git SHA), so Sentry can
    // tell which deploy an error comes from and pick the matching source maps.
    sentryRelease: process.env.SENTRY_RELEASE ?? '',
    devUserId: '',
    // The project the function runs in, set by Terraform.
    firebaseProjectId: '',
    // Dev only: the origin the simulator reaches this server at.
    publicBaseUrl: 'http://127.0.0.1:3000',
  },
})
