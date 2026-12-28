import csv
import io
import unittest
from import_linkedin import merge, read_export

HEADER = "First Name,Last Name,Company,Job Title,Text,Creation Date,Status\r\n"
ROW = 'Renée,Li,"Acme, Inc",VP,"Excellent ""lead"".\r\n\r\nThank you.",2025-02-03,VISIBLE\r\n'


class ImportTests(unittest.TestCase):
    def test_roundtrip(self):
        rows = list(read_export(io.StringIO("Notes:\n\n" + HEADER + ROW * 2)))
        saved = merge([], rows)
        self.assertEqual(len(saved), 1)
        self.assertEqual(saved[0]["text"], ['Excellent "lead".', 'Thank you.'])
        self.assertEqual(saved[0]["dateGiven"], "February 3, 2025")
        saved[0]["profileUrl"] = "https://www.linkedin.com/in/example/"
        self.assertEqual(merge(saved, rows), saved)

    def test_visibility(self):
        self.assertEqual(list(read_export(io.StringIO(HEADER + ROW.replace("VISIBLE", "HIDDEN")))), [])

    def test_invalid_input(self):
        for data in ["bad header", HEADER + ROW.replace("2025-02-03", "bad date"), HEADER + '"bad']:
            self.assertRaises((ValueError, csv.Error), lambda: list(read_export(io.StringIO(data))))
