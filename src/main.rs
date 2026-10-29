use ec_games::{router, AppState};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let mut bind = "127.0.0.1:3000".to_string();
    let mut args = std::env::args().skip(1);
    while let Some(arg) = args.next() {
        match arg.as_str() {
            "--bind" => {
                bind = args
                    .next()
                    .ok_or_else(|| anyhow::anyhow!("--bind needs an address"))?
            }
            "--data-dir" => {
                let _ = args
                    .next()
                    .ok_or_else(|| anyhow::anyhow!("--data-dir needs a path"))?;
            }
            "--help" | "-h" => {
                println!("ec-games [--bind 127.0.0.1:3000]");
                return Ok(());
            }
            other => anyhow::bail!("Unknown argument: {other}"),
        }
    }
    let state = AppState::memory();
    let listener = tokio::net::TcpListener::bind(&bind).await?;
    println!("DB-2 server: http://{bind}");
    axum::serve(listener, router(state)).await?;
    Ok(())
}
