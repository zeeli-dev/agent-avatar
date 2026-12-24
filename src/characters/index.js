// Registry of every character. Order here is the order in docs and VARIANTS.

import avo from './avo.js';
import axo from './axo.js';
import batsy from './batsy.js';
import bean from './bean.js';
import beat from './beat.js';
import berry from './berry.js';
import bloop from './bloop.js';
import boba from './boba.js';
import boo from './boo.js';
import buzz from './buzz.js';
import byte from './byte.js';
import chomp from './chomp.js';
import cuppy from './cuppy.js';
import dewy from './dewy.js';
import dona from './dona.js';
import dotty from './dotty.js';
import ember from './ember.js';
import flan from './flan.js';
import flutter from './flutter.js';
import fuzz from './fuzz.js';
import glitch from './glitch.js';
import gumbo from './gumbo.js';
import helio from './helio.js';
import hexi from './hexi.js';
import impy from './impy.js';
import iris from './iris.js';
import kero from './kero.js';
import loot from './loot.js';
import lovey from './lovey.js';
import luma from './luma.js';
import luna from './luna.js';
import maca from './maca.js';
import melon from './melon.js';
import mochi from './mochi.js';
import moss from './moss.js';
import neko from './neko.js';
import nimbus from './nimbus.js';
import octo from './octo.js';
import orbit from './orbit.js';
import peachy from './peachy.js';
import petal from './petal.js';
import pinch from './pinch.js';
import piney from './piney.js';
import pip from './pip.js';
import popsi from './popsi.js';
import prickle from './prickle.js';
import puffy from './puffy.js';
import pugsy from './pugsy.js';
import quack from './quack.js';
import rex from './rex.js';
import ringo from './ringo.js';
import rolo from './rolo.js';
import scoop from './scoop.js';
import shelly from './shelly.js';
import shroom from './shroom.js';
import smokey from './smokey.js';
import spike from './spike.js';
import sprout from './sprout.js';
import squish from './squish.js';
import starla from './starla.js';
import sunny from './sunny.js';
import tagz from './tagz.js';
import tama from './tama.js';
import teddy from './teddy.js';
import telly from './telly.js';
import terra from './terra.js';
import toasty from './toasty.js';
import turbo from './turbo.js';
import wally from './wally.js';
import whirl from './whirl.js';
import yeti from './yeti.js';
import zesty from './zesty.js';
import zoomy from './zoomy.js';
import zorp from './zorp.js';

export const SETS = [
  { id: 'jellies', title: 'Jellies' },
  { id: 'fruit', title: 'Fruit bowl' },
  { id: 'sweets', title: 'Sweet shop' },
  { id: 'bots', title: 'Little bots' },
  { id: 'reef', title: 'Reef' },
  { id: 'monsters', title: 'Tiny monsters' },
  { id: 'sky', title: 'Sky' },
  { id: 'garden', title: 'Garden' },
  { id: 'characters', title: 'Old friends' },
  { id: 'party', title: 'Party crew' },
  { id: 'wild', title: 'Wild bunch' },
  { id: 'edgy', title: 'Edgy crew' },
];

export const CHARACTERS = Object.fromEntries(
  [
    bloop,
    bean,
    dewy,
    starla,
    petal,
    lovey,
    hexi,
    squish,
    berry,
    peachy,
    zesty,
    melon,
    piney,
    avo,
    dona,
    scoop,
    cuppy,
    maca,
    flan,
    popsi,
    telly,
    gumbo,
    tama,
    rolo,
    beat,
    whirl,
    puffy,
    luma,
    axo,
    pinch,
    wally,
    shelly,
    fuzz,
    moss,
    yeti,
    batsy,
    impy,
    loot,
    sunny,
    luna,
    zoomy,
    ringo,
    iris,
    terra,
    prickle,
    shroom,
    helio,
    dotty,
    flutter,
    sprout,
    mochi,
    byte,
    orbit,
    teddy,
    pip,
    kero,
    boo,
    neko,
    rex,
    boba,
    octo,
    buzz,
    nimbus,
    toasty,
    quack,
    zorp,
    turbo,
    ember,
    smokey,
    pugsy,
    spike,
    glitch,
    tagz,
    chomp,
  ].map((c) => [c.name, c]),
);
export const VARIANTS = Object.keys(CHARACTERS);
