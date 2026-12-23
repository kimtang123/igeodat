import http.server, socketserver, functools, sys
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def end_headers(self):
        self.send_header('Cache-Control','max-age=600')
        super().end_headers()
    def log_message(self, *a): pass
with socketserver.ThreadingTCPServer(('127.0.0.1', int(sys.argv[1])), functools.partial(H, directory=sys.argv[2])) as s:
    s.allow_reuse_address = True
    s.serve_forever()
