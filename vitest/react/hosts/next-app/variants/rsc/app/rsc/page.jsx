// No 'use client' on this route: Semi's dist modules carry the directive, so compound parts are imported by name
import { Button, Input, Tooltip, TypographyText, TypographyTitle } from '@fibrae/semi-ui-react';
import { IconHome } from '@fibrae/semi-icons-react';
import Hydrated from '../hydrated';

export default function Page() {
    return (
        <main>
            <TypographyTitle heading={3}>rsc title</TypographyTitle>
            <TypographyText>rsc text</TypographyText>
            <IconHome id="rsc-icon" />
            <Button id="rsc-button" theme="solid" type="primary">
                rsc button
            </Button>
            <Input id="rsc-input" defaultValue="rsc-input-value" prefix={<IconHome id="rsc-prefix-icon" />} />
            <Tooltip content="rsc tooltip content">
                <Button id="rsc-tooltip-trigger">rsc hover</Button>
            </Tooltip>
            <Hydrated />
        </main>
    );
}
