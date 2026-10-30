"""Isolated loopback HTTP process ownership for offline evidence clients."""
import json
import socket
import subprocess
import time
import urllib.request


class OwnedServer:
    def __init__(self, binary, app_root, log_path, request_timeout=600):
        self.binary, self.app_root = binary, app_root
        self.log_path, self.request_timeout = log_path, request_timeout
        self.process = self.log = None

    @property
    def stopped(self):
        return self.process is None or self.process.poll() is not None

    def __enter__(self):
        try:
            with socket.socket() as probe:
                probe.bind(('127.0.0.1', 0))
                port = probe.getsockname()[1]
            if port == 3000:
                raise RuntimeError('Refusing the user launch port')
            self.base = f'http://127.0.0.1:{port}'
            self.log = self.log_path.open('w')
            self.process = subprocess.Popen([str(self.binary.resolve()), '--bind', f'127.0.0.1:{port}'],
                cwd=self.app_root, stdin=subprocess.DEVNULL, stdout=self.log, stderr=self.log)
            deadline = time.monotonic() + 60
            while time.monotonic() < deadline:
                try:
                    self.call(path='/api/health')
                    return self
                except OSError:
                    if self.stopped:
                        raise RuntimeError('Owned server exited during startup')
                    time.sleep(.05)
            raise RuntimeError('Owned server startup exceeded 60 seconds')
        except BaseException:
            self.__exit__(None, None, None)
            raise

    def call(self, body=None, path='/api/bats/experiment'):
        if self.stopped:
            raise RuntimeError('Owned server is not running')
        request = urllib.request.Request(self.base + path,
            data=None if body is None else json.dumps(body).encode(),
            headers={'Content-Type': 'application/json'})
        with urllib.request.urlopen(request, timeout=self.request_timeout) as response:
            return json.load(response)

    def __exit__(self, _kind, _value, _traceback):
        if not self.stopped:
            self.process.terminate()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.kill()
                self.process.wait()
        if self.log is not None:
            self.log.close()
