import globals from "globals";
export default [{
  files: ["**/*.js"],
  languageOptions: { ecmaVersion: 2023, sourceType: "script", globals: { ...globals.browser } },
  rules: {
    "no-undef": "error", "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }], "no-redeclare": "error",
    "no-dupe-keys": "error", "no-unreachable": "error", "no-dupe-else-if": "error", "no-self-assign": "error",
    "no-self-compare": "error", "no-constant-condition": ["error", { checkLoops: false }], "no-unsafe-negation": "error",
    "no-cond-assign": "error", "use-isnan": "error", "valid-typeof": "error", "no-const-assign": "error",
    "no-loss-of-precision": "error", "no-sparse-arrays": "error", "no-template-curly-in-string": "warn",
    "no-useless-escape": "off", "no-unused-expressions": ["warn", { allowShortCircuit: true, allowTernary: true }],
    "eqeqeq": ["warn", "smart"], "no-shadow": "off", "no-use-before-define": "off", "no-fallthrough": "error",
    "no-duplicate-case": "error", "no-empty": ["warn", { allowEmptyCatch: true }], "no-inner-declarations": "off"
  }
}];
