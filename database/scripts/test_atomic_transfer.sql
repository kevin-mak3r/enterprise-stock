-- Run only in the disposable test schema. Identity counters advance even after rollback.
whenever sqlerror exit failure rollback
set serveroutput on
declare
  tid number;
  mid number;
  st varchar2(100);
  msg varchar2(4000);
  qty number;
  n number;
begin
  savepoint test_begin;
  qty:=fn_get_product_available_stock(1,1);
  select count(*) into n from inventory_movements;
  sp_process_inventory_movement(1,1,'ADJUST_OUT',0,1,'TEST','1',1,'test',mid,st,msg);
  if st <> 'ERROR_INVALID_QUANTITY' then raise_application_error(-20100,st); end if;
  insert into stock_transfers(transfer_number,source_warehouse_id,destination_warehouse_id,requested_by,status)
    values('ES4-TEST',1,2,1,'PENDING') returning transfer_id into tid;
  insert into stock_transfer_items(transfer_id,product_id,quantity_requested) values(tid,1,1);
  insert into stock_transfer_items(transfer_id,product_id,quantity_requested) values(tid,2,999999);
  sp_process_stock_transfer(tid,1,st,msg);
  if st <> 'ERROR_INSUFFICIENT_STOCK' or fn_get_product_available_stock(1,1)<>qty then raise_application_error(-20101,st||msg); end if;
  select count(*)-n into n from inventory_movements;
  if n<>0 then raise_application_error(-20102,'partial movements'); end if;
  delete from stock_transfer_items where transfer_id=tid and product_id=2;
  sp_process_stock_transfer(tid,1,st,msg);
  if st <> 'SUCCESS' or fn_get_product_available_stock(1,1)<>qty-1 then raise_application_error(-20103,st||msg); end if;
  rollback to test_begin;
  dbms_output.put_line('PLSQL PASS');
exception when others then rollback; raise;
end;
/
