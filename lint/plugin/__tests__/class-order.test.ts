import { RuleTester } from 'vite-plus/lint/plugins-dev';
import { describe, it } from 'vitest';
import classOrder from '../class-order.ts';

RuleTester.describe = describe;
RuleTester.it = it;

new RuleTester().run('class-order', classOrder, {
    valid: [
        {
            name: 'fields, constructor and methods in order, `#` private first in each group',
            filename: 'a.ts',
            code: `class A {
    #count = 0;
    name = 'a';
    constructor() {}
    #step() {}
    run = () => this.#step();
}
`,
        },
        {
            name: 'an instance field may read a static member by class name',
            filename: 'a.ts',
            code: `class A {
    static base = 1;
    value = A.base;
}
`,
        },
    ],
    invalid: [
        {
            name: 'reports misordered members, the private keyword and initializers reading this, and does not fix them',
            filename: 'a.ts',
            code: `class A {
    run() {}
    private secret = 1;
    copy = this.secret;
}
`,
            output: null,
            errors: [
                { line: 3, message: 'secret: use a `#` private member instead of the TS `private` keyword' },
                { line: 3, message: 'secret: public field after public method' },
                { line: 4, message: 'copy: initializer reads this.secret; read it lazily, e.g. `debounce(() => this.#x(), 100)`' },
            ],
        },
        {
            name: 'reports a static field reading the class by name',
            filename: 'a.ts',
            code: `class A {
    static b = A.a;
    static a = 1;
}
`,
            output: null,
            errors: [{ line: 2, message: 'b: initializer reads A.a; read it lazily, e.g. `debounce(() => this.#x(), 100)`' }],
        },
        {
            name: 'moves members with the comments attached to them and leaves blank lines and detached comments in place',
            filename: 'a.ts',
            code: `class A {
    run() {
        return 1;
    }

    // section note

    // counter
    #count = 0; // starts at 0
    name = 'a';
    constructor() {}
}
`,
            output: `class A {
    // counter
    #count = 0; // starts at 0

    // section note

    name = 'a';
    constructor() {}
    run() {
        return 1;
    }
}
`,
            errors: [{ line: 9, message: '#count: #private field after public method' }],
        },
        {
            name: 'does not fix when a wrapper field reads another member at construction',
            filename: 'a.ts',
            code: `class A {
    onClick = () => {};
    #handler = this.onClick.bind(this);
}
`,
            output: null,
            errors: [{ line: 3, message: '#handler: #private method after public method' }],
        },
        {
            name: 'moves a signature member together with its semicolon',
            filename: 'a.ts',
            code: `abstract class A {
    run() {}
    abstract stop(): void;
    [key: string]: unknown;
}
`,
            output: `abstract class A {
    [key: string]: unknown;
    run() {}
    abstract stop(): void;
}
`,
            errors: [{ line: 4, message: 'TSIndexSignature: public index signature after public method' }],
        },
        {
            name: 'reports a member with no agreed place',
            filename: 'a.ts',
            code: `class A {
    static {}
}
`,
            output: null,
            errors: [{ line: 2, message: 'StaticBlock: unsupported class element StaticBlock; give it a place in coding-style.md first' }],
        },
    ],
});
