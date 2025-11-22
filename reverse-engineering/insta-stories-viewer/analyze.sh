#!/bin/bash

# Instagram Stories Viewer API 分析脚本
# 快速分析捕获的网络数据

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}Instagram Stories Viewer API 分析工具${NC}"
echo "=================================="
echo ""

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}错误: 未找到Node.js${NC}"
    echo "请先安装Node.js: https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}✓${NC} Node.js版本: $(node --version)"
echo ""

# 查找最新的捕获文件
CAPTURED_FILE=""

if [ $# -eq 0 ]; then
    echo "正在查找捕获的数据文件..."

    # 在当前目录和captured-data目录查找
    LATEST_FILE=$(find . -name "insta-stories-api-capture-*.json" -o -name "*-capture-*.json" 2>/dev/null | sort -r | head -n 1)

    if [ -z "$LATEST_FILE" ]; then
        echo -e "${YELLOW}警告: 未找到捕获的数据文件${NC}"
        echo ""
        echo "使用方法:"
        echo "  $0 <captured-file.json>"
        echo ""
        echo "或者:"
        echo "  1. 访问 https://insta-stories-viewer.com"
        echo "  2. 在浏览器控制台运行 network-interceptor.js"
        echo "  3. 使用网站功能"
        echo "  4. 在控制台运行 exportCapturedData()"
        echo "  5. 运行此脚本分析下载的文件"
        exit 1
    fi

    CAPTURED_FILE="$LATEST_FILE"
    echo -e "${GREEN}✓${NC} 找到文件: $CAPTURED_FILE"
else
    CAPTURED_FILE="$1"

    if [ ! -f "$CAPTURED_FILE" ]; then
        echo -e "${RED}错误: 文件不存在: $CAPTURED_FILE${NC}"
        exit 1
    fi
fi

echo ""
echo "=================================="
echo "开始分析..."
echo "=================================="
echo ""

# 运行分析
node api-analyzer.js "$CAPTURED_FILE"

# 检查输出文件
ANALYSIS_FILE="${CAPTURED_FILE%.json}-analysis.json"
CURL_FILE="${CAPTURED_FILE%.json}-curl-examples.txt"

echo ""
echo "=================================="
echo "分析完成！"
echo "=================================="
echo ""

if [ -f "$ANALYSIS_FILE" ]; then
    echo -e "${GREEN}✓${NC} 分析报告: $ANALYSIS_FILE"

    # 显示摘要
    echo ""
    echo "--- 摘要 ---"

    if command -v jq &> /dev/null; then
        # 使用jq美化输出
        echo ""
        jq -r '.summary | to_entries | .[] | "  \(.key): \(.value)"' "$ANALYSIS_FILE"

        echo ""
        echo "--- Instagram API端点 ---"
        INSTAGRAM_COUNT=$(jq '.instagramSpecific | length' "$ANALYSIS_FILE")
        echo "  找到 $INSTAGRAM_COUNT 个Instagram相关API"

        if [ "$INSTAGRAM_COUNT" -gt 0 ]; then
            jq -r '.instagramSpecific[0:5] | .[] | "  \(.method) \(.url)"' "$ANALYSIS_FILE"
        fi

        echo ""
        echo "--- 常见参数 (前10个) ---"
        jq -r '.commonParameters | to_entries[0:10] | .[] | "  \(.key): \(.value.count)次"' "$ANALYSIS_FILE"

    else
        echo ""
        echo -e "${YELLOW}提示: 安装jq以获得更好的输出格式${NC}"
        echo "  sudo apt-get install jq  # Ubuntu/Debian"
        echo "  brew install jq          # macOS"
    fi
fi

if [ -f "$CURL_FILE" ]; then
    echo ""
    echo -e "${GREEN}✓${NC} curl示例: $CURL_FILE"
fi

echo ""
echo "=================================="
echo "下一步操作"
echo "=================================="
echo ""
echo "1. 查看分析报告:"
echo "   cat $ANALYSIS_FILE | jq ."
echo ""
echo "2. 查看curl示例:"
echo "   cat $CURL_FILE"
echo ""
echo "3. 测试API端点:"
echo "   node api-client.js test $ANALYSIS_FILE"
echo ""
echo "4. 查看端点信息:"
echo "   node api-client.js info $ANALYSIS_FILE"
echo ""

# 询问是否要查看详细报告
echo -n "是否现在查看详细分析报告? [y/N] "
read -r response

if [[ "$response" =~ ^[Yy]$ ]]; then
    if command -v jq &> /dev/null; then
        cat "$ANALYSIS_FILE" | jq . | less
    else
        cat "$ANALYSIS_FILE" | less
    fi
fi

echo ""
echo -e "${GREEN}完成！${NC}"
