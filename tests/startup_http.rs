use std::{
    io::{Read, Write},
    net::{SocketAddr, TcpListener, TcpStream},
    process::{Child, Command, Stdio},
    thread,
    time::{Duration, Instant},
};

struct OwnServer(Child);

impl Drop for OwnServer {
    fn drop(&mut self) {
        let _ = self.0.kill();
        let _ = self.0.wait();
    }
}

fn available_address() -> SocketAddr {
    TcpListener::bind("127.0.0.1:0")
        .unwrap()
        .local_addr()
        .unwrap()
}

fn health(address: SocketAddr) -> std::io::Result<String> {
    get(address, "/api/health")
}

fn get(address: SocketAddr, path: &str) -> std::io::Result<String> {
    let mut stream = TcpStream::connect_timeout(&address, Duration::from_millis(200))?;
    stream.set_read_timeout(Some(Duration::from_millis(500)))?;
    write!(
        stream,
        "GET {path} HTTP/1.0\r\nHost: localhost\r\nConnection: close\r\n\r\n"
    )?;
    let mut response = String::new();
    stream.read_to_string(&mut response)?;
    Ok(response)
}

fn launch(address: SocketAddr, directory: &std::path::Path) -> OwnServer {
    OwnServer(
        Command::new(env!("CARGO_BIN_EXE_ec-games"))
            .args(["--bind", &address.to_string(), "--data-dir"])
            .arg(directory)
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap(),
    )
}

#[test]
fn a_second_server_refuses_shared_state_while_the_first_keeps_serving_http() {
    let directory = tempfile::tempdir().unwrap();
    let first_address = available_address();
    let mut first = launch(first_address, directory.path());
    let deadline = Instant::now() + Duration::from_secs(5);
    loop {
        assert!(first.0.try_wait().unwrap().is_none(), "first server exited");
        if health(first_address).is_ok_and(|response| response.contains("\"status\":\"ok\"")) {
            break;
        }
        assert!(
            Instant::now() < deadline,
            "first server did not become healthy"
        );
        thread::sleep(Duration::from_millis(10));
    }

    let second_address = available_address();
    assert_ne!(first_address, second_address);
    let mut second = launch(second_address, directory.path());
    let deadline = Instant::now() + Duration::from_secs(2);
    let status = loop {
        if let Some(status) = second.0.try_wait().unwrap() {
            break status;
        }
        assert!(
            Instant::now() < deadline,
            "second server accepted an already-used state directory"
        );
        thread::sleep(Duration::from_millis(10));
    };
    assert!(!status.success());
    let mut error = String::new();
    second
        .0
        .stderr
        .take()
        .unwrap()
        .read_to_string(&mut error)
        .unwrap();
    assert!(error.contains("Cannot lock runtime directory"), "{error}");
    assert!(health(first_address).unwrap().contains("\"status\":\"ok\""));
}

#[test]
fn browser_entry_routes_serve_html_successfully_without_masking_missing_assets_or_apis() {
    let directory = tempfile::tempdir().unwrap();
    let assets = directory.path().join("web/dist");
    std::fs::create_dir_all(&assets).unwrap();
    let html = "<!doctype html><title>DB-2 entry fixture</title>";
    std::fs::write(assets.join("index.html"), html).unwrap();
    let address = available_address();
    let mut server = OwnServer(
        Command::new(env!("CARGO_BIN_EXE_ec-games"))
            .args(["--bind", &address.to_string(), "--data-dir"])
            .arg(directory.path().join("state"))
            .current_dir(directory.path())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .unwrap(),
    );
    let deadline = Instant::now() + Duration::from_secs(5);
    loop {
        assert!(server.0.try_wait().unwrap().is_none(), "server exited");
        if health(address).is_ok_and(|response| response.contains("\"status\":\"ok\"")) {
            break;
        }
        assert!(Instant::now() < deadline, "server did not become healthy");
        thread::sleep(Duration::from_millis(10));
    }
    for path in ["/capture", "/capture/", "/team/3", "/team/3/"] {
        let response = get(address, path).unwrap();
        assert_eq!(
            response.split_whitespace().nth(1),
            Some("200"),
            "{path}: {response}"
        );
        assert!(
            response
                .to_ascii_lowercase()
                .contains("content-type: text/html"),
            "{path}: {response}"
        );
        assert!(response.contains(html), "{path}: {response}");
    }
    for path in ["/assets/missing.js", "/api/missing"] {
        let response = get(address, path).unwrap();
        assert_eq!(
            response.split_whitespace().nth(1),
            Some("404"),
            "{path}: {response}"
        );
    }
    let response = health(address).unwrap();
    assert_eq!(response.split_whitespace().nth(1), Some("200"));
    assert!(response.contains("\"status\":\"ok\""));
}
