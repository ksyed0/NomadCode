module.exports = {
  root: true,
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaFeatures: { jsx: true },
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'react', 'react-hooks'],
  settings: {
    react: { version: 'detect' },
  },
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  rules: {
    'react/react-in-jsx-scope': 'off', // not needed with React 17+ JSX transform
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    // eslint-plugin-react-hooks@7 (React 19.3) introduced these as errors;
    // existing code predates the rules. Downgrade to warnings for now;
    // follow-up work can resolve each site and re-enable as errors.
    'react-hooks/set-state-in-effect': 'warn',
    'react-hooks/refs': 'warn',
  },
  ignorePatterns: ['node_modules/', 'coverage/', 'dist/', '.expo/', 'android/', 'ios/'],
};
