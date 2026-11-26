from app.core.config import Settings


def test_development_configuration_defaults() -> None:
    settings = Settings(_env_file=None)

    assert settings.app_env == "development"
    assert settings.cors_origins == ["http://localhost:5173"]
    assert settings.api_v1_prefix == "/api/v1"


def test_cors_origins_accept_csv() -> None:
    settings = Settings(
        _env_file=None,
        cors_origins="http://localhost:5173, https://example.com",
    )

    assert settings.cors_origins == [
        "http://localhost:5173",
        "https://example.com",
    ]


def test_cors_origins_accept_csv_from_environment(monkeypatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173, https://example.com")

    settings = Settings(_env_file=None)

    assert settings.cors_origins == [
        "http://localhost:5173",
        "https://example.com",
    ]


def test_cors_origins_reject_invalid_app_environment() -> None:
    try:
        Settings(_env_file=None, app_env="invalid")
    except ValueError:
        return
    raise AssertionError("Invalid app environment should fail configuration validation")
