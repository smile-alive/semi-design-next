import { memo, useRef, useState } from 'react';
import clsx from 'clsx';
import { cssClasses } from '@fibrae/semi-foundation/components/tabs/constants';
import TabsFoundation from '@fibrae/semi-foundation/components/tabs/foundation';
import CSSAnimation from '../../internal/css-animation';
import { useTabsContext } from './context';
import { getPanelId, getTabId } from './ids';
import type { TabPaneProps } from './interface';

function TabPane({ ref, className, style, children, itemKey, tabIndex, disabled, icon, tab, closable, ...rest }: TabPaneProps) {
    const { classNames, styles, activeKey, lazyRender, panes, tabPaneMotion: motion, tabPosition, prevActiveKey, forceDisableMotion, tabsId } = useTabsContext('Tabs.TabPane');

    const overlayRef = useRef<HTMLDivElement>(null);

    const active = activeKey === itemKey;

    const [activated, setActivated] = useState(active);

    if (active && !activated) {
        setActivated(true);
    }

    const shouldRender = lazyRender ? activated || active : true;

    const { startClassName, hasMotion } = TabsFoundation.getPaneMotion({
        itemKey,
        activeKey,
        prevActiveKey,
        paneKeys: panes.map((pane) => pane.itemKey),
        tabPosition,
        tabPaneMotion: motion,
        forceDisableMotion,
    });

    return (
        <div
            {...rest}
            ref={ref}
            id={getPanelId(tabsId, itemKey)}
            className={clsx(
                className,
                {
                    [cssClasses.TABS_PANE_INACTIVE]: !active,
                    [cssClasses.TABS_PANE_ACTIVE]: active,
                    [cssClasses.TABS_PANE]: true,
                },
                classNames?.pane
            )}
            style={{ ...style, ...styles?.pane }}
            aria-hidden={active ? 'false' : 'true'}
            aria-labelledby={getTabId(tabsId, itemKey)}
            role="tabpanel"
            tabIndex={tabIndex || 0}
            x-semi-prop="children"
        >
            <CSSAnimation startClassName={startClassName} animationState={active ? 'enter' : 'leave'} getElement={() => overlayRef.current} motion={hasMotion}>
                {({ animationClassName, animationEventsNeedBind }) => (
                    <div ref={overlayRef} className={clsx(cssClasses.TABS_PANE_MOTION_OVERLAY, animationClassName)} x-semi-prop="children" {...animationEventsNeedBind}>
                        {shouldRender && children}
                    </div>
                )}
            </CSSAnimation>
        </div>
    );
}

export default Object.assign(memo(TabPane), { elementType: 'Tabs.TabPane' });
