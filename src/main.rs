use ec_games::{router, AppState};
use std::path::PathBuf;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let mut bind = "127.0.0.1:3000".to_string();
    let mut data = PathBuf::from(".local/state");
    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--bind" => {
                bind = args
                    .next()
                    .ok_or_else(|| anyhow::anyhow!("--bind needs an address"))?
            }
            "--data-dir" => {
                data = PathBuf::from(
                    args.next()
                        .ok_or_else(|| anyhow::anyhow!("--data-dir needs a path"))?,
                )
            }
            "--help" | "-h" => {
                println!("ec-games [--bind 127.0.0.1:3000] [--data-dir .local/state]");
                return Ok(());
            }
            other => anyhow::bail!("Unknown argument: {other}"),
        }
    }
    let state = AppState::open(data)?;
    let listener = tokio::net::TcpListener::bind(&bind).await?;
    println!("DB-2 server: http://{bind}");
    axum::serve(listener, router(state)).await?;
    Ok(())
}
