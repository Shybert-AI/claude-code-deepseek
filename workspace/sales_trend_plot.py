import pandas as pd
import matplotlib.pyplot as plt
import os
import matplotlib

def check_chinese_font():
    """检查系统是否支持中文字体"""
    font_list = matplotlib.font_manager.findSystemFonts(fontpaths=None, fontext='ttf')
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'SimSun', 'KaiTi', 'FangSong']
    
    for font in font_list:
        font_name = os.path.splitext(os.path.basename(font))[0]
        if any(ch_font in font_name for ch_font in chinese_fonts):
            return True
    return False

def main():
    # 读取数据
    try:
        df = pd.read_excel('../sales_data.xlsx')
    except FileNotFoundError:
        print("错误: 找不到文件 ../sales_data.xlsx")
        return
    except Exception as e:
        print(f"读取文件时出错: {e}")
        return
    
    # 自动识别列名
    date_col = None
    sales_col = None
    
    # 可能的列名（中英文）
    possible_date_cols = ['日期', 'Date', 'date', '时间', 'Time', 'time', '月份', 'Month', 'month']
    possible_sales_cols = ['销售额', 'Sales', 'sales', '销量', 'Revenue', 'revenue', '金额', 'Amount', 'amount']
    
    for col in df.columns:
        if col in possible_date_cols:
            date_col = col
        if col in possible_sales_cols:
            sales_col = col
    
    # 如果没找到标准列名，使用前两列
    if date_col is None:
        date_col = df.columns[0]
    if sales_col is None:
        sales_col = df.columns[1] if len(df.columns) > 1 else df.columns[0]
    
    # 检查中文字体支持
    has_chinese_font = check_chinese_font()
    
    # 设置中文字体
    if has_chinese_font:
        plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'SimSun']
        plt.rcParams['axes.unicode_minus'] = False
    
    # 创建图形
    plt.figure(figsize=(12, 6))
    
    # 绘制折线图
    plt.plot(df[date_col], df[sales_col], marker='o', linewidth=2, markersize=6)
    
    # 设置标题和标签
    if has_chinese_font:
        plt.title('销售额趋势图', fontsize=16, fontweight='bold')
        plt.xlabel('日期', fontsize=12)
        plt.ylabel('销售额', fontsize=12)
    else:
        plt.title('Sales Trend', fontsize=16, fontweight='bold')
        plt.xlabel('Date', fontsize=12)
        plt.ylabel('Sales', fontsize=12)
    
    # 设置网格
    plt.grid(True, alpha=0.3)
    
    # 自动调整x轴标签
    plt.xticks(rotation=45)
    plt.tight_layout()
    
    # 保存图片
    try:
        plt.savefig('./output.png', dpi=300, bbox_inches='tight')
        print("图表已保存为 ./output.png")
    except Exception as e:
        print(f"保存图片时出错: {e}")
        return
    
    # 显示图表
    plt.show()

if __name__ == "__main__":
    main()
