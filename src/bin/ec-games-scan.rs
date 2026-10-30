use ec_games::scanner::{recognize, ScanOptions};

fn main() -> anyhow::Result<()> {
    let mut options = ScanOptions::default();
    let mut image = None;
    let mut args = std::env::args().skip(1);
    while let Some(argument) = args.next() {
        match argument.as_str() {
            "--image" => image = args.next(),
            "--template" => options.template = args.next(),
            "--export-crops" => {
                options.export_crops = Some(
                    args.next()
                        .ok_or_else(|| anyhow::anyhow!("Missing crop directory"))?
                        .into(),
                )
            }
            "--rotation" => {
                options.rotation = Some(
                    args.next()
                        .ok_or_else(|| anyhow::anyhow!("Missing rotation"))?
                        .parse()?,
                )
            }
            "--help" | "-h" => {
                println!(
                    "ec-games-scan --image FILE [--template DB2-L|DB2-E|DB2-E4 --rotation 0|90|180|270] [--export-crops DIR]"
                );
                return Ok(());
            }
            other => anyhow::bail!("Unknown argument: {other}"),
        }
    }
    let bytes = std::fs::read(image.ok_or_else(|| anyhow::anyhow!("--image is required"))?)?;
    match recognize(&bytes, &options) {
        Ok(result) => println!("{}", serde_json::to_string(&result)?),
        Err(error) => {
            println!(
                "{}",
                serde_json::json!({"error":{"code":error.code,"message":error.message}})
            );
            std::process::exit(1);
        }
    }
    Ok(())
}
