"""Danh mục quán ăn, quán cà phê tại TP.HCM.

collect.py   chạy công cụ thu thập theo từng khu vực, có giới hạn an toàn
sanitize.py  biến file CSV thô thành snapshot không còn dữ liệu cá nhân
rules.py     mỗi quy tắc làm sạch là một hàm nhỏ
clean.py     dòng lệnh: python -m catalogue.clean <snapshot_dir>
report.py    báo cáo chất lượng dữ liệu
"""
