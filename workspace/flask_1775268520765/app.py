from flask import Flask, render_template, send_file, jsonify
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import os
import sys
from pathlib import Path

app = Flask(__name__)

def detect_chinese_font():
    """检测系统中是否存在中文字体"""
    import matplotlib.font_manager as fm
    
    # 常见中文字体列表
    chinese_fonts = ['SimHei', 'Microsoft YaHei', 'STHeiti', 'STKaiti', 'STSong', 
                     'STFangsong', 'STXihei', 'STZhongsong', 'FZShuTi', 'FZYaoti',
                     'AR PL UMing CN', 'AR PL UKai CN', 'WenQuanYi Micro Hei',
                     'WenQuanYi Zen Hei', 'DejaVu Sans', 'Arial Unicode MS']
    
    system_fonts = [f.name for f in fm.fontManager.ttflist]
    
    for font in chinese_fonts:
        if any(font.lower() in f.lower() for f in system_fonts):
            return font
    
    return None

def setup_matplotlib():
    """设置matplotlib，解决中文乱码问题"""
    chinese_font = detect_chinese_font()
    
    if chinese_font:
        plt.rcParams['font.sans-serif'] = [chinese_font]
        plt.rcParams['axes.unicode_minus'] = False
        return True
    else:
        return False

def load_and_prepare_data():
    """加载并准备数据"""
    try:
        # 读取Excel文件
        file_path = Path('../sales_data.xlsx')
        if not file_path.exists():
            raise FileNotFoundError(f"数据文件不存在: {file_path}")
        
        df = pd.read_excel(file_path)
        
        # 自动识别列名（中文或英文）
        date_col = None
        sales_col = None
        
        # 可能的日期列名（中英文）
        date_keywords = ['date', '日期', '时间', 'time', 'day', '天', 'month', '月份', 'year', '年份']
        # 可能的销售额列名（中英文）
        sales_keywords = ['sales', '销售额', '销量', 'amount', '金额', 'revenue', '收入', 'value', '数值']
        
        # 查找日期列
        for col in df.columns:
            col_lower = str(col).lower()
            for keyword in date_keywords:
                if keyword in col_lower:
                    date_col = col
                    break
            if date_col:
                break
        
        # 查找销售额列
        for col in df.columns:
            col_lower = str(col).lower()
            for keyword in sales_keywords:
                if keyword in col_lower:
                    sales_col = col
                    break
            if sales_col:
                break
        
        # 如果没有找到，使用前两列
        if not date_col and len(df.columns) >= 1:
            date_col = df.columns[0]
        if not sales_col and len(df.columns) >= 2:
            sales_col = df.columns[1]
        
        # 确保数据是数值类型
        if sales_col in df.columns:
            df[sales_col] = pd.to_numeric(df[sales_col], errors='coerce')
        
        return df, date_col, sales_col
        
    except Exception as e:
        raise Exception(f"数据加载失败: {str(e)}")

def create_sales_chart():
    """创建销售趋势图表"""
    try:
        df, date_col, sales_col = load_and_prepare_data()
        
        if df.empty:
            raise ValueError("数据为空")
        
        # 设置matplotlib
        has_chinese_font = setup_matplotlib()
        
        # 创建图表
        plt.figure(figsize=(12, 6))
        
        # 尝试将日期列转换为datetime
        try:
            df[date_col] = pd.to_datetime(df[date_col])
            df = df.sort_values(by=date_col)
            x_values = df[date_col]
            x_label = 'Date' if not has_chinese_font else '日期'
        except:
            x_values = df[date_col]
            x_label = 'Date' if not has_chinese_font else '日期'
        
        # 绘制折线图
        plt.plot(x_values, df[sales_col], marker='o', linewidth=2, markersize=6)
        
        # 设置标题和标签
        if has_chinese_font:
            plt.title('销售趋势图', fontsize=16, pad=20)
            plt.xlabel(x_label, fontsize=12)
            plt.ylabel('销售额', fontsize=12)
        else:
            plt.title('Sales Trend', fontsize=16, pad=20)
            plt.xlabel(x_label, fontsize=12)
            plt.ylabel('Sales', fontsize=12)
        
        # 添加网格
        plt.grid(True, alpha=0.3)
        
        # 自动调整x轴标签角度
        if len(x_values) > 10:
            plt.xticks(rotation=45, ha='right')
        
        # 调整布局
        plt.tight_layout()
        
        # 保存图片
        output_path = './output.png'
        plt.savefig(output_path, dpi=300, bbox_inches='tight')
        plt.close()
        
        return True, output_path
        
    except Exception as e:
        return False, str(e)

@app.route('/')
def index():
    """主页"""
    try:
        df, date_col, sales_col = load_and_prepare_data()
        
        # 获取数据统计信息
        stats = {
            'total_records': len(df),
            'date_column': str(date_col),
            'sales_column': str(sales_col),
            'total_sales': float(df[sales_col].sum()) if sales_col in df.columns else 0,
            'average_sales': float(df[sales_col].mean()) if sales_col in df.columns else 0,
            'max_sales': float(df[sales_col].max()) if sales_col in df.columns else 0,
            'min_sales': float(df[sales_col].min()) if sales_col in df.columns else 0
        }
        
        # 获取前10行数据用于展示
        preview_data = df.head(10).to_dict('records')
        
        return render_template('index.html', 
                             stats=stats, 
                             preview_data=preview_data,
                             columns=list(df.columns))
    
    except Exception as e:
        return render_template('error.html', error_message=str(e))

@app.route('/generate_chart')
def generate_chart():
    """生成图表"""
    success, result = create_sales_chart()
    
    if success:
        return jsonify({
            'success': True,
            'message': '图表生成成功',
            'image_url': '/get_chart'
        })
    else:
        return jsonify({
            'success': False,
            'message': f'图表生成失败: {result}'
        })

@app.route('/get_chart')
def get_chart():
    """获取生成的图表"""
    try:
        return send_file('./output.png', mimetype='image/png')
    except:
        return jsonify({'success': False, 'message': '图表文件不存在'})

@app.route('/data')
def get_data():
    """获取原始数据"""
    try:
        df, _, _ = load_and_prepare_data()
        return jsonify({
            'success': True,
            'data': df.to_dict('records'),
            'columns': list(df.columns)
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/stats')
def get_stats():
    """获取统计数据"""
    try:
        df, date_col, sales_col = load_and_prepare_data()
        
        stats = {
            'success': True,
            'total_records': len(df),
            'date_column': str(date_col),
            'sales_column': str(sales_col),
            'total_sales': float(df[sales_col].sum()) if sales_col in df.columns else 0,
            'average_sales': float(df[sales_col].mean()) if sales_col in df.columns else 0,
            'max_sales': float(df[sales_col].max()) if sales_col in df.columns else 0,
            'min_sales': float(df[sales_col].min()) if sales_col in df.columns else 0,
            'data_range': {
                'start': str(df[date_col].iloc[0]) if len(df) > 0 else '',
                'end': str(df[date_col].iloc[-1]) if len(df) > 0 else ''
            }
        }
        
        return jsonify(stats)
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

if __name__ == '__main__':
    # 创建必要的目录
    os.makedirs('templates', exist_ok=True)
    
    # 创建简单的HTML模板
    templates_dir = Path('templates')
    
    # 创建index.html
    index_html = '''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sales Data Analysis</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
            padding: 20px;
        }
        
        .container {
            max-width: 
