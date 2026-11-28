// The StyleX plugin runs before @vitejs/plugin-vue, which compiles `<script setup>` inside the SFC module, so in dev it
// never sees an SFC's own stylex.create; the styles live in a .ts module
import * as stylex from '@stylexjs/stylex';

export const styles = stylex.create({
    padding: { padding: 0 },
    body: { padding: 0 },
});
