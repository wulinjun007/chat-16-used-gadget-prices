# -*- coding: utf-8 -*-
# 100 个受控规格型号（本站整理：型号与规格组合，不含任何价格）。规格请以官方参数核对后再用于采集。
CAT_FACTORS = {
 "手机": "成色（屏幕/边框）、电池健康、存储、版本（国行/海外/有锁）、维修史（换屏/换电池）、配件",
 "平板": "成色、电池循环、存储、WLAN/蜂窝、配件（笔/键盘）",
 "笔记本": "成色、电池循环、内存/硬盘、键盘与屏幕瑕疵、保修剩余、充电器",
 "相机": "快门次数、传感器与卡口状况、成色、配件（电池/充电器）、保修",
 "游戏机": "成色、手柄漂移、版本（日版/港版/国行）、是否破解、配件与包装",
 "耳机穿戴": "电池续航、成色、配件、是否单耳更换、序列号可查",
 "其它": "成色、电池、配件完整度、激活/绑定状态",
}
P = [
 ("手机","Apple","iPhone 11","128GB"),("手机","Apple","iPhone 12 mini","128GB"),("手机","Apple","iPhone 12","128GB"),("手机","Apple","iPhone 13","128GB"),("手机","Apple","iPhone 13 Pro","256GB"),
 ("手机","Apple","iPhone 14","128GB"),("手机","Apple","iPhone 14 Pro","256GB"),("手机","Apple","iPhone 14 Pro Max","256GB"),("手机","Apple","iPhone 15","128GB"),("手机","Apple","iPhone 15 Plus","128GB"),
 ("手机","Apple","iPhone 15 Pro","256GB"),("手机","Apple","iPhone 15 Pro Max","256GB"),("手机","Apple","iPhone 16","128GB"),("手机","Apple","iPhone 16 Pro","256GB"),("手机","Apple","iPhone 16 Pro Max","256GB"),
 ("手机","Apple","iPhone SE（第 3 代）","64GB"),("手机","Samsung","Galaxy S23","8GB+256GB"),("手机","Samsung","Galaxy S23 Ultra","12GB+256GB"),("手机","Samsung","Galaxy S24","8GB+256GB"),("手机","Samsung","Galaxy S24 Ultra","12GB+256GB"),
 ("手机","Samsung","Galaxy Z Flip5","8GB+256GB"),("手机","Samsung","Galaxy Z Fold5","12GB+256GB"),("手机","Samsung","Galaxy A54","8GB+256GB"),("手机","Google","Pixel 7","128GB"),("手机","Google","Pixel 7 Pro","128GB"),
 ("手机","Google","Pixel 8","128GB"),("手机","Google","Pixel 8 Pro","128GB"),("手机","Google","Pixel 9","128GB"),("手机","Xiaomi","Xiaomi 13","12GB+256GB"),("手机","Xiaomi","Xiaomi 14","12GB+256GB"),
 ("手机","Xiaomi","Xiaomi 14 Ultra","16GB+512GB"),("手机","Xiaomi","Redmi K70","12GB+256GB"),("手机","Huawei","Mate 60 Pro","12GB+512GB"),("手机","Huawei","P60 Pro","8GB+256GB"),("手机","OPPO","Find X7 Ultra","16GB+512GB"),
 ("手机","vivo","X100 Pro","16GB+512GB"),("手机","OnePlus","OnePlus 12","16GB+512GB"),("手机","Honor","Magic6 Pro","16GB+512GB"),("手机","Nothing","Phone (2)","12GB+256GB"),("手机","Sony","Xperia 1 V","12GB+256GB"),
 ("平板","Apple","iPad（第 9 代）","64GB WLAN"),("平板","Apple","iPad（第 10 代）","64GB WLAN"),("平板","Apple","iPad Air（第 5 代，M1）","64GB WLAN"),("平板","Apple","iPad Air 11 英寸（M2）","128GB WLAN"),("平板","Apple","iPad Pro 11 英寸（第 4 代，M2）","128GB WLAN"),
 ("平板","Apple","iPad Pro 12.9 英寸（第 6 代，M2）","128GB WLAN"),("平板","Apple","iPad mini（第 6 代）","64GB WLAN"),("平板","Samsung","Galaxy Tab S9","8GB+128GB WLAN"),("平板","Xiaomi","Xiaomi Pad 6","8GB+128GB"),("平板","Huawei","MatePad Pro 11 英寸（2024）","12GB+256GB"),
 ("笔记本","Apple","MacBook Air 13 英寸（M1）","8GB+256GB"),("笔记本","Apple","MacBook Air 13 英寸（M2）","8GB+256GB"),("笔记本","Apple","MacBook Air 13 英寸（M3）","8GB+256GB"),("笔记本","Apple","MacBook Pro 13 英寸（M2）","8GB+256GB"),("笔记本","Apple","MacBook Pro 14 英寸（M1 Pro）","16GB+512GB"),
 ("笔记本","Apple","MacBook Pro 16 英寸（M1 Pro）","16GB+512GB"),("笔记本","Apple","MacBook Pro 14 英寸（M3）","8GB+512GB"),("笔记本","Apple","MacBook Pro 14 英寸（M3 Pro）","18GB+512GB"),("笔记本","Apple","Mac mini（M2）","8GB+256GB"),("笔记本","Apple","Mac mini（M4）","16GB+256GB"),
 ("笔记本","Lenovo","ThinkPad X1 Carbon Gen 11","16GB+512GB"),("笔记本","Lenovo","拯救者 Y9000P 2023（RTX 4060）","16GB+1TB"),("笔记本","Dell","XPS 13 9315","16GB+512GB"),("笔记本","ASUS","ROG Zephyrus G14 2023（RTX 4060）","16GB+512GB"),("笔记本","Microsoft","Surface Pro 9（i5）","8GB+256GB"),
 ("相机","Sony","α7 IV（ILCE-7M4）","机身"),("相机","Sony","α7C II（ILCE-7CM2）","机身"),("相机","Sony","ZV-E10","机身"),("相机","Canon","EOS R6 Mark II","机身"),("相机","Canon","EOS R50","机身"),
 ("相机","Nikon","Z6 II","机身"),("相机","Fujifilm","X-T5","机身"),("相机","Fujifilm","X100V","—"),("相机","Fujifilm","X100VI","—"),("相机","Ricoh","GR III","—"),
 ("游戏机","Nintendo","Switch（OLED 款）","64GB"),("游戏机","Nintendo","Switch（续航增强版）","32GB"),("游戏机","Nintendo","Switch Lite","32GB"),("游戏机","Sony","PlayStation 5（光驱版，初代）","825GB"),("游戏机","Sony","PlayStation 5 Slim（光驱版）","1TB"),
 ("游戏机","Microsoft","Xbox Series X","1TB"),("游戏机","Microsoft","Xbox Series S","512GB"),("游戏机","Valve","Steam Deck OLED","512GB"),("游戏机","Valve","Steam Deck（LCD）","256GB"),
 ("耳机穿戴","Apple","AirPods Pro（第 2 代，USB-C）","—"),("耳机穿戴","Apple","AirPods Pro（第 2 代，Lightning）","—"),("耳机穿戴","Apple","AirPods（第 3 代）","—"),("耳机穿戴","Sony","WH-1000XM5","—"),("耳机穿戴","Sony","WF-1000XM5","—"),
 ("耳机穿戴","Bose","QuietComfort Ultra 头戴式","—"),("耳机穿戴","Apple","Apple Watch Series 9","45mm 铝金属 GPS"),("耳机穿戴","Apple","Apple Watch Ultra 2","49mm"),("耳机穿戴","Garmin","fēnix 7","47mm 标准版"),("耳机穿戴","Amazon","Kindle Paperwhite（第 11 代）","8GB"),
 ("其它","DJI","Mini 4 Pro","标准版（RC-N2 遥控器）"),("其它","DJI","Osmo Pocket 3","标准版"),("其它","GoPro","HERO12 Black","—"),("其它","Insta360","X3","—"),("其它","Apple","Apple Pencil（第 2 代）","—"),("其它","Apple","Magic Keyboard（iPad Pro 11 英寸/Air）","—"),
]
PRODUCTS = [dict(id="P%03d" % (i + 1), cat=c, brand=b, model=m, spec=s) for i, (c, b, m, s) in enumerate(P)]
assert len(PRODUCTS) == 100, len(PRODUCTS)
DEMO_PRODUCTS = [dict(id="D01", cat="手机", brand="演示", model="演示机 A（虚构）", spec="128GB"), dict(id="D02", cat="笔记本", brand="演示", model="演示本 B（虚构）", spec="16GB+512GB"), dict(id="D03", cat="游戏机", brand="演示", model="演示掌机 C（虚构）", spec="512GB")]
