const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['dist*/**', '.expo/*', 'supabase/functions/*', 'src/lib/database.types.ts'] },
  { rules: { 'react/no-unescaped-entities': 'off' } },
  // Reanimated shared values are mutated by design.
  { files: ['src/components/Pole.tsx', 'src/components/Press.tsx', 'src/app/index.tsx', 'src/app/book/done.tsx'], rules: { 'react-hooks/immutability': 'off' } },
]);
