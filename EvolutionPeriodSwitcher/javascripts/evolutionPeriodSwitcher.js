/**
 * EvolutionPeriodSwitcher - Override period selector behavior for range periods.
 *
 * When period=range, the default handlePeriod() rewrites self.param['period']
 * to the clicked period (e.g. 'day'), losing the original range context.
 * This script replaces that behavior: it keeps period=range, preserves the
 * original date range, and adds force_evolution_period for the server-side
 * OverridableEvolutionPeriodSelector to pick up.
 *
 * Matomo 6: the core binds the period click as a delegated handler
 * ('click.reportAction' on the scope returned by _periodsScope()), and the
 * period menu is rendered by Vue (PeriodsMenu.vue). We therefore unbind and
 * rebind on the same scope/namespace/selector instead of on the icons.
 */
(function ($, require) {
    var exports = require('piwik/UI');
    var EvolutionProto = exports.JqplotEvolutionGraphDataTable.prototype;
    var originalPostBind = EvolutionProto.postBindEventsAndApplyStyleHook;
    var PERIOD_SELECTOR = '.dataTablePeriods .tableIcon';

    function markActive(scope, period) {
        $(PERIOD_SELECTOR, scope).each(function () {
            var $el = $(this);
            var isActive = $el.attr('data-period') === period;
            $el.toggleClass('activeIcon', isActive);
            $el.attr('aria-checked', isActive ? 'true' : 'false');
        });
    }

    EvolutionProto.postBindEventsAndApplyStyleHook = function (domElem) {
        if (originalPostBind) {
            originalPostBind.call(this, domElem);
        }

        var self = this;
        var evolutionPeriod = self.param.evolutionPeriod;

        // Only act when we're in range mode with an evolution period set by the plugin
        if (!evolutionPeriod || self.param.period !== 'range') {
            return;
        }

        var scope = typeof self._periodsScope === 'function' ? self._periodsScope(domElem) : $(domElem);

        // The Vue menu renders a tick later, so highlight after it is in the DOM.
        setTimeout(function () {
            markActive(scope, self.param.evolutionPeriod);
        }, 0);

        // Replace the delegated click handler bound by the core handlePeriod()
        scope.off('click.reportAction', PERIOD_SELECTOR)
            .on('click.reportAction', PERIOD_SELECTOR, function () {
                var newPeriod = $(this).attr('data-period');
                if (!newPeriod || newPeriod === self.param.evolutionPeriod) {
                    return;
                }

                markActive(scope, newPeriod);

                // Keep period=range and the original date, just add force_evolution_period
                self.param['force_evolution_period'] = newPeriod;
                self.param['evolutionPeriod'] = newPeriod;
                self.reloadAjaxDataTable();
            });
    };
})(jQuery, require);
