function getReceiptMock() {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 400, 600);

    ctx.fillStyle = "#000000";
    ctx.font = "16px monospace";

    ctx.fillText("STACJA PALIW ORLEN", 120, 50);
    ctx.fillText("NIP: 123-456-78-90", 120, 70);
    ctx.fillText("----------------------------------", 20, 100);

    ctx.fillText("BENZYNA BEZOLOWIOWA 95", 20, 130);
    ctx.fillText("ILOSC: 45.12 x 6.55", 20, 150);

    ctx.fillText("----------------------------------", 20, 180);
    ctx.font = "bold 20px monospace";
    ctx.fillText("SUMA PLN 295.53", 20, 220);

    ctx.font = "16px monospace";
    ctx.fillText("----------------------------------", 20, 260);
    ctx.fillText("ZAPŁACONO KARTĄ", 20, 290);

    return canvas.toDataURL("image/jpeg");
}
window.getReceiptMock = getReceiptMock;
