"""Add Which Breaker from the integrations page. There is nothing to fill in."""

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN


class WhichBreakerConfigFlow(ConfigFlow, domain=DOMAIN):
    """One click setup."""

    VERSION = 1

    async def async_step_user(self, user_input=None) -> ConfigFlowResult:
        if user_input is None:
            return self.async_show_form(step_id="user")
        return self.async_create_entry(title="Which Breaker", data={})
