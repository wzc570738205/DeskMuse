from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
from PIL import Image
root=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('BROWSER_EXECUTABLE'),headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={"width":1090,"height":820})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'app/index.html').as_uri());page.wait_for_selector('#poseCards .card.chosen')
 page.screenshot(path=str(root/'preview-main.png'))
 assert page.locator('#poseCards .card').count()==10
 page.get_by_role('button',name='八字坐 / W 坐').click();expect(page.locator("#poseName")).to_contain_text("八字")
 page.locator('[data-tab=wardrobe]').click();page.get_by_role('button',name='浅芋紫').click();expect(page.locator("#outfitName")).to_contain_text("浅芋紫")
 assert page.locator('#poseName').inner_text()=='八字坐 / W 坐'
 page.screenshot(path=str(root/'preview-wardrobe.png'))
 page.locator('[data-tab=editor]').click();page.locator('#template').select_option('cross')
 b=page.locator('#skeleton').bounding_box();x=b['x']+180/360*b['width'];y=b['y']+122/440*b['height'];page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+22,y-14);page.mouse.up()
 page.screenshot(path=str(root/'preview-editor.png'))
 page.locator('#customName').fill('我的测试姿势')
 page.locator('#imageFile').set_input_files(str(root/'app/assets/cream-cross.png'))
 expect(page.locator("#poseName")).to_have_text("我的测试姿势")
 page.reload();expect(page.locator("#poseName")).to_have_text("我的测试姿势")
 page.locator('[data-tab=settings]').click();page.locator('#size').fill('400');page.locator('#size').dispatch_event('change');page.wait_for_timeout(300);page.reload();page.locator('[data-tab=settings]').click();assert page.locator('#size').input_value()=='400'
 page.locator('[data-tab=interaction]').click()
 expect(page.locator('#inputStatus')).to_contain_text('网页演示')
 assert page.locator('#inputSync').is_disabled()
 page.locator('[data-sync-test=key]').click()
 expect(page.locator('#status')).to_have_text('敲键盘')
 page.wait_for_timeout(70)
 page.screenshot(path=str(root/'preview-input.png'))
 box=page.locator('#character').bounding_box()
 page.mouse.move(box['x']+box['width']*0.85,box['y']+box['height']*0.18)
 page.wait_for_timeout(130)
 right=page.locator('#character').screenshot()
 page.mouse.move(box['x']+box['width']*0.15,box['y']+box['height']*0.18)
 page.wait_for_timeout(130)
 left=page.locator('#character').screenshot()
 assert left!=right,"pointer gaze should visibly change the workbench frame"
 page.screenshot(path=str(root/'preview-gaze.png'))
 page.locator('[data-sync-test=click]').click()
 expect(page.locator('#status')).to_have_text('点击鼠标')
 assert not errors,errors
 print('PASS: page load, all preset cards, pose switching, wardrobe matching, joint drag, import custom image, persistence, size settings, keyboard/mouse animation demos; no page errors.')
 browser.close()
