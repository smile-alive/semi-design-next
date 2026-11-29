import type { Linter } from 'eslint';
import vue from 'eslint-plugin-vue';
import accessibility from 'eslint-plugin-vuejs-accessibility';
import { defineConfig } from 'eslint/config';
import { templateTernary } from '../template-ternary.ts';
import { builtinOwnLine } from './builtin-own-line.vue.ts';
import { vueExemptions } from './exemptions.ts';

// SFC templates, which oxlint cannot parse (D-2); `overlappingRules` turns off what oxlint checks in the script
export function vueEslint(overlappingRules: Linter.Config[]) {
    return defineConfig(
        {
            files: ['**/*.vue'],
            // `extends` intersects each extension's files with the base files
            extends: [vue.configs['flat/essential'], accessibility.configs['flat/recommended'], overlappingRules],
            languageOptions: { parserOptions: { parser: '@typescript-eslint/parser' } },
            plugins: { semi: { rules: { 'builtin-own-line': builtinOwnLine, 'template-ternary': templateTernary } } },
            rules: {
                'semi/builtin-own-line': 'error',
                'semi/template-ternary': 'error',
                // Core no-unused-vars counts the parameters of a function type as unused; vue-tsc's noUnusedParameters checks SFC parameters
                'no-unused-vars': ['error', { ignoreRestSiblings: true, args: 'none', caughtErrors: 'none' }],
                // D-2: components keep Semi's names, including single words and reserved DOM names such as Nav
                'vue/multi-word-component-names': 'off',
                'vue/no-reserved-component-names': 'off',
                'vue/html-self-closing': ['error', { html: { void: 'always', normal: 'always', component: 'always' } }],
                'vue/no-useless-v-bind': 'error',
                'vue/no-useless-mustaches': 'error',
                'vue/prefer-true-attribute-shorthand': ['error', 'always'],
                'vue/v-bind-style': ['error', 'shorthand', { sameNameShorthand: 'never' }],
                'vue/v-on-style': ['error', 'shorthand'],
                'vue/v-slot-style': ['error', 'shorthand'],
                'vue/component-name-in-template-casing': ['error', 'PascalCase'],
                'vue/attribute-hyphenation': ['error', 'never'],
                'vue/v-on-event-hyphenation': ['error', 'never'],
                'vue/attributes-order': ['error', { alphabetical: true }],
                'vue/no-template-target-blank': 'error',
                'vue/padding-line-between-blocks': 'error',
                'vue/block-order': ['error', { order: ['script', 'template'] }],
                // semi/component-order orders every script block as a <script setup>
                'vue/component-api-style': ['error', ['script-setup']],
                'vue/prefer-define-options': 'error',
                'vue/define-props-declaration': 'error',
                'vue/define-emits-declaration': 'error',
                'vue/require-macro-variable-name': 'error',
                'vue/define-macros-order': ['error', { order: ['defineOptions', 'defineProps', 'defineEmits', 'defineSlots', 'defineModel'], defineExposeLast: true }],
                'vue/prefer-use-template-ref': 'error',
                // One name per value: templates read the macro bindings for props and emit, and Vue's $attrs and $slots for
                // what callers pass through; the attrs and slots bindings exist only for the script
                'vue/no-restricted-syntax': [
                    'error',
                    { selector: 'Identifier[name=/^\\$(props|emit)$/]:not(MemberExpression[computed=false] > Identifier.property)', message: 'Use props.x and emit() in templates.' },
                    {
                        selector: 'Identifier[name=/^(attrs|slots)$/]:not(MemberExpression[computed=false] > Identifier.property, Property[computed=false] > Identifier.key, TSTypeQuery > Identifier.exprName)',
                        message: 'Use $attrs and $slots in templates; the attrs and slots bindings are for the script.',
                    },
                ],
            },
        },
        vueExemptions.map(({ files, templateOff = [] }) => ({
            files: files.map((file) => ['**/*.vue', file]),
            rules: Object.fromEntries(templateOff.map((rule) => [rule, 'off' as const])),
        }))
    );
}
